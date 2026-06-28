---
name: flutter-state-data
description: Riverpod state management (@riverpod annotation, AsyncNotifier, FutureProvider, StateNotifier), Dio HTTP client dengan interceptor, Retrofit type-safe API, Freezed data class, json_serializable, local storage (SharedPreferences, Hive, Isar), AsyncValue handling, dan testing dengan Riverpod overrides. Load saat task menyentuh state, API, atau penyimpanan data lokal di Flutter.
---

# Flutter State & Data

## Riverpod — Setup

### pubspec.yaml dependencies

```yaml
dependencies:
  flutter_riverpod: ^2.5.1
  riverpod_annotation: ^2.3.5
  dio: ^5.4.3
  freezed_annotation: ^2.4.1
  json_annotation: ^4.9.0
  fpdart: ^1.1.0
  shared_preferences: ^2.2.3
  hive_flutter: ^1.1.0
  isar: ^3.1.0+1
  isar_flutter_libs: ^3.1.0+1

dev_dependencies:
  build_runner: ^2.4.9
  riverpod_generator: ^2.4.0
  freezed: ^2.5.2
  json_serializable: ^6.8.0
  isar_generator: ^3.1.0+1
  riverpod_lint: ^2.3.10

# Jalankan code gen:
# dart run build_runner watch --delete-conflicting-outputs
```

---

## Riverpod Providers

### @riverpod function — computed value / simple state

```dart
// providers/theme_provider.dart
import 'package:riverpod_annotation/riverpod_annotation.dart';
part 'theme_provider.g.dart';

@riverpod
ThemeMode themeMode(ThemeModeRef ref) {
  // dapat dibaca prefs dari provider lain
  return ThemeMode.system;
}
```

### @riverpod class + AsyncNotifier — async state + mutation

```dart
// features/subscription/presentation/providers/subscription_provider.dart
import 'package:riverpod_annotation/riverpod_annotation.dart';
part 'subscription_provider.g.dart';

@riverpod
class SubscriptionList extends _$SubscriptionList {
  @override
  Future<List<Subscription>> build() async {
    // dipanggil otomatis saat pertama kali di-watch
    final repository = ref.watch(subscriptionRepositoryProvider);
    final result = await repository.getSubscriptions();
    return result.fold(
      (failure) => throw Exception(failure.message),
      (subscriptions) => subscriptions,
    );
  }

  Future<void> create(SubscriptionInsert data) async {
    final repository = ref.read(subscriptionRepositoryProvider);
    final result = await repository.createSubscription(data);
    result.fold(
      (failure) => throw Exception(failure.message),
      (_) => ref.invalidateSelf(),   // trigger rebuild setelah create
    );
  }

  Future<void> update(String id, SubscriptionUpdate data) async {
    final repository = ref.read(subscriptionRepositoryProvider);
    final result = await repository.updateSubscription(id, data);
    result.fold(
      (failure) => throw Exception(failure.message),
      (_) => ref.invalidateSelf(),
    );
  }

  Future<void> delete(String id) async {
    final repository = ref.read(subscriptionRepositoryProvider);
    final result = await repository.deleteSubscription(id);
    result.fold(
      (failure) => throw Exception(failure.message),
      (_) => ref.invalidateSelf(),
    );
  }
}
```

### @riverpod class + Notifier — sync state

```dart
@riverpod
class SubscriptionFilter extends _$SubscriptionFilter {
  @override
  FilterState build() => const FilterState();

  void setSearch(String query) => state = state.copyWith(search: query);
  void setStatus(SubscriptionStatus? status) => state = state.copyWith(status: status);
  void setSort(SortField field) {
    if (state.sortField == field) {
      state = state.copyWith(
        sortDirection: state.sortDirection == SortDirection.asc
            ? SortDirection.desc
            : SortDirection.asc,
      );
    } else {
      state = state.copyWith(sortField: field, sortDirection: SortDirection.asc);
    }
  }
  void reset() => state = const FilterState();
}

@freezed
class FilterState with _$FilterState {
  const factory FilterState({
    @Default('') String search,
    SubscriptionStatus? status,
    @Default(SortField.renewalDate) SortField sortField,
    @Default(SortDirection.asc) SortDirection sortDirection,
  }) = _FilterState;
}
```

### FutureProvider — data sekali fetch (tidak perlu mutation)

```dart
@riverpod
Future<DashboardStats> dashboardStats(DashboardStatsRef ref) async {
  final repository = ref.watch(subscriptionRepositoryProvider);
  final result = await repository.getDashboardStats();
  return result.fold(
    (failure) => throw Exception(failure.message),
    (stats) => stats,
  );
}

// Invalidate manual
ref.invalidate(dashboardStatsProvider);

// Auto-invalidate saat dependency berubah
@riverpod
Future<List<Subscription>> filteredSubscriptions(FilteredSubscriptionsRef ref) async {
  final filter = ref.watch(subscriptionFilterProvider);  // reactive watch
  final repository = ref.watch(subscriptionRepositoryProvider);
  final result = await repository.getSubscriptions(filter: filter);
  return result.fold(
    (failure) => throw Exception(failure.message),
    (data) => data,
  );
}
```

### StreamProvider — realtime / WebSocket

```dart
@riverpod
Stream<List<Notification>> notifications(NotificationsRef ref) {
  final service = ref.watch(notificationServiceProvider);
  return service.notificationsStream();
}
```

---

## AsyncValue Handling

```dart
// Di build() widget
final state = ref.watch(subscriptionListProvider);

// Pattern 1: .when() — paling umum
state.when(
  data: (subscriptions) => SubscriptionListView(items: subscriptions),
  loading: () => const SkeletonList(),
  error: (error, stack) => ErrorState(
    message: error.toString(),
    onRetry: () => ref.invalidate(subscriptionListProvider),
  ),
)

// Pattern 2: .whenData() — transform data saja, forward loading/error
final count = ref.watch(subscriptionListProvider).whenData((list) => list.length);

// Pattern 3: switch expression (Dart 3+)
switch (state) {
  AsyncData(:final value)  => SubscriptionListView(items: value),
  AsyncLoading()           => const SkeletonList(),
  AsyncError(:final error) => ErrorState(message: error.toString()),
}

// Pattern 4: akses nilai sekarang tanpa rebuild (di event handler)
void _export() {
  final subscriptions = ref.read(subscriptionListProvider).valueOrNull;
  if (subscriptions == null) return;
  exportToCsv(subscriptions);
}
```

---

## ref.watch vs ref.read vs ref.listen

```dart
@override
Widget build(BuildContext context, WidgetRef ref) {
  // ref.watch — reactive, rebuild widget saat value berubah
  // HANYA pakai di build()
  final filter = ref.watch(subscriptionFilterProvider);

  // ref.read — non-reactive, ambil nilai sekali
  // HANYA pakai di callback/event handler
  ElevatedButton(
    onPressed: () {
      ref.read(subscriptionListProvider.notifier).delete(id);
    },
    child: const Text('Hapus'),
  )

  // ref.listen — side effect saat value berubah (SnackBar, dialog, navigate)
  // Pakai di build() tapi TIDAK reactive ke UI
  ref.listen(subscriptionListProvider, (previous, next) {
    next.whenOrNull(
      error: (error, _) => showSnackBar(context, error.toString(), isError: true),
    );
  });

  return ...;
}
```

---

## Dio HTTP Client

```dart
// core/network/dio_client.dart
@riverpod
Dio dio(DioRef ref) {
  final dio = Dio(BaseOptions(
    baseUrl: const String.fromEnvironment(
      'API_BASE_URL',
      defaultValue: 'https://api.example.com/v1',
    ),
    connectTimeout: const Duration(seconds: 10),
    receiveTimeout: const Duration(seconds: 30),
    headers: {'Content-Type': 'application/json'},
  ));

  dio.interceptors.addAll([
    _AuthInterceptor(ref),
    LogInterceptor(
      requestBody: true,
      responseBody: true,
      logPrint: debugPrint,
    ),
    _RetryInterceptor(dio),
  ]);

  return dio;
}

// Auth interceptor
class _AuthInterceptor extends Interceptor {
  _AuthInterceptor(this._ref);
  final Ref _ref;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    // final token = _ref.read(authTokenProvider);
    // if (token != null) {
    //   options.headers['Authorization'] = 'Bearer $token';
    // }
    handler.next(options);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    // handle 401 → refresh token atau logout
    if (err.response?.statusCode == 401) {
      // _ref.read(authProvider.notifier).logout();
    }
    handler.next(err);
  }
}

// Retry interceptor
class _RetryInterceptor extends Interceptor {
  _RetryInterceptor(this._dio);
  final Dio _dio;

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    if (err.type == DioExceptionType.connectionTimeout &&
        err.requestOptions.extra['retryCount'] == null) {
      err.requestOptions.extra['retryCount'] = 1;
      try {
        final response = await _dio.fetch(err.requestOptions);
        handler.resolve(response);
        return;
      } catch (_) {}
    }
    handler.next(err);
  }
}
```

---

## Error Handling dari DioException

```dart
// core/error/failure.dart
sealed class Failure {
  const Failure({required this.message});
  final String message;
}
class ServerFailure     extends Failure { const ServerFailure({required super.message}); }
class NetworkFailure    extends Failure { const NetworkFailure({required super.message}); }
class NotFoundFailure   extends Failure { const NotFoundFailure({required super.message}); }
class UnauthorizedFailure extends Failure { const UnauthorizedFailure({required super.message}); }
class UnknownFailure    extends Failure { const UnknownFailure({required super.message}); }

// Helper untuk convert DioException → Failure
Failure dioExceptionToFailure(DioException e) {
  return switch (e.type) {
    DioExceptionType.connectionTimeout ||
    DioExceptionType.receiveTimeout    ||
    DioExceptionType.sendTimeout       => const NetworkFailure(message: 'Koneksi timeout. Periksa jaringan Anda.'),
    DioExceptionType.connectionError   => const NetworkFailure(message: 'Tidak ada koneksi internet.'),
    DioExceptionType.badResponse => switch (e.response?.statusCode) {
      401   => UnauthorizedFailure(message: 'Sesi berakhir. Silakan login kembali.'),
      404   => NotFoundFailure(message: 'Data tidak ditemukan.'),
      >= 500 => ServerFailure(message: 'Server error: ${e.response?.statusCode}'),
      _     => ServerFailure(message: 'Request gagal: ${e.response?.statusCode}'),
    },
    _ => UnknownFailure(message: e.message ?? 'Terjadi kesalahan tidak diketahui.'),
  };
}

// Pakai di repository
@override
Future<Either<Failure, List<Subscription>>> getSubscriptions() async {
  try {
    final response = await _dio.get('/subscriptions');
    final list = (response.data as List)
        .map((e) => SubscriptionModel.fromJson(e))
        .toList();
    return Right(list.map((m) => m.toEntity()).toList());
  } on DioException catch (e) {
    return Left(dioExceptionToFailure(e));
  } on Exception catch (e) {
    return Left(UnknownFailure(message: e.toString()));
  }
}
```

---

## Freezed Data Class

```dart
// Model (Data Layer) — dengan json_serializable
@freezed
class SubscriptionModel with _$SubscriptionModel {
  const factory SubscriptionModel({
    required String id,
    @JsonKey(name: 'tool_name') required String toolName,
    required String department,
    @JsonKey(name: 'renewal_date') required String renewalDate,  // ISO date string
    @JsonKey(name: 'monthly_cost') required double monthlyCost,
    required String status,
    String? notes,
    @JsonKey(name: 'created_at') required String createdAt,
    @JsonKey(name: 'updated_at') required String updatedAt,
  }) = _SubscriptionModel;

  factory SubscriptionModel.fromJson(Map<String, dynamic> json) =>
      _$SubscriptionModelFromJson(json);
}

// Extension untuk convert ke Entity
extension SubscriptionModelX on SubscriptionModel {
  Subscription toEntity() => Subscription(
    id: id,
    toolName: toolName,
    department: department,
    renewalDate: DateTime.parse(renewalDate),
    monthlyCost: monthlyCost,
    status: SubscriptionStatus.values.firstWhere(
      (s) => s.name == status,
      orElse: () => SubscriptionStatus.active,
    ),
    notes: notes,
  );
}

// Entity (Domain Layer) — tanpa JSON
@freezed
class Subscription with _$Subscription {
  const factory Subscription({
    required String id,
    required String toolName,
    required String department,
    required DateTime renewalDate,
    required double monthlyCost,
    required SubscriptionStatus status,
    String? notes,
  }) = _Subscription;

  const Subscription._();  // private constructor untuk custom getter

  int get daysUntilRenewal {
    final today = DateTime.now();
    return renewalDate.difference(DateTime(today.year, today.month, today.day)).inDays;
  }

  bool get isExpiringSoon => daysUntilRenewal <= 7 && daysUntilRenewal > 0;
  bool get isExpired => daysUntilRenewal < 0;
}

// Input DTOs (tidak butuh id, created_at, updated_at)
@freezed
class SubscriptionInsert with _$SubscriptionInsert {
  const factory SubscriptionInsert({
    required String toolName,
    required String department,
    required String renewalDate,
    required double monthlyCost,
    required SubscriptionStatus status,
    String? notes,
  }) = _SubscriptionInsert;

  factory SubscriptionInsert.fromJson(Map<String, dynamic> json) =>
      _$SubscriptionInsertFromJson(json);
}
```

---

## Local Storage

### SharedPreferences — simple key-value

```dart
// core/local/prefs_service.dart
@riverpod
Future<SharedPreferences> sharedPreferences(SharedPreferencesRef ref) async {
  return SharedPreferences.getInstance();
}

@riverpod
class UserPrefs extends _$UserPrefs {
  @override
  Future<UserPrefsState> build() async {
    final prefs = await ref.watch(sharedPreferencesProvider.future);
    return UserPrefsState(
      themeMode: ThemeMode.values[prefs.getInt('theme_mode') ?? 0],
      defaultView: prefs.getString('default_view') ?? 'list',
    );
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    final prefs = await ref.read(sharedPreferencesProvider.future);
    await prefs.setInt('theme_mode', mode.index);
    ref.invalidateSelf();
  }
}
```

### Hive — complex objects, ringan

```dart
// main.dart
void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Hive.initFlutter();
  Hive.registerAdapter(CachedSubscriptionAdapter());
  runApp(const ProviderScope(child: MyApp()));
}

// model
@HiveType(typeId: 0)
class CachedSubscription extends HiveObject {
  @HiveField(0) late String id;
  @HiveField(1) late String toolName;
  @HiveField(2) late double monthlyCost;
}

// repository
@riverpod
Future<Box<CachedSubscription>> subscriptionBox(SubscriptionBoxRef ref) async {
  return Hive.openBox<CachedSubscription>('subscriptions');
}

// Pakai
final box = await ref.read(subscriptionBoxProvider.future);
await box.put(sub.id, CachedSubscription()
  ..id = sub.id
  ..toolName = sub.toolName
  ..monthlyCost = sub.monthlyCost);

final cached = box.get(id);
```

### Isar — complex queries, SQL-like

```dart
// model
@collection
class IsarSubscription {
  Id get isarId => fastHash(id);
  late String id;
  late String toolName;
  late String department;
  @Index() late String status;
  late double monthlyCost;
}

// main.dart init
final isar = await Isar.open([IsarSubscriptionSchema]);

// CRUD
// Write
await isar.writeTxn(() async {
  await isar.isarSubscriptions.put(IsarSubscription()
    ..id = sub.id
    ..toolName = sub.toolName
    ..status = sub.status.name
    ..monthlyCost = sub.monthlyCost);
});

// Query
final actives = await isar.isarSubscriptions
    .filter()
    .statusEqualTo('active')
    .findAll();

// Stream (realtime)
isar.isarSubscriptions.watchLazy(fireImmediately: true)
    .listen((_) => ref.invalidateSelf());
```

---

## Offline-First Pattern

```dart
@riverpod
class SubscriptionList extends _$SubscriptionList {
  @override
  Future<List<Subscription>> build() async {
    // 1. return cache dulu (jika ada)
    final cache = await _loadFromCache();
    if (cache.isNotEmpty) {
      // mulai fetch di background, update state saat selesai
      _fetchAndUpdateCache().ignore();
      return cache;
    }
    // 2. tidak ada cache → fetch dari network
    return _fetchAndUpdateCache();
  }

  Future<List<Subscription>> _loadFromCache() async {
    final box = await ref.read(subscriptionBoxProvider.future);
    return box.values.map((c) => c.toEntity()).toList();
  }

  Future<List<Subscription>> _fetchAndUpdateCache() async {
    final repository = ref.read(subscriptionRepositoryProvider);
    final result = await repository.getSubscriptions();
    return result.fold(
      (failure) => throw Exception(failure.message),
      (subscriptions) async {
        await _updateCache(subscriptions);
        return subscriptions;
      },
    );
  }

  Future<void> _updateCache(List<Subscription> subscriptions) async {
    final box = await ref.read(subscriptionBoxProvider.future);
    await box.clear();
    for (final sub in subscriptions) {
      await box.put(sub.id, sub.toCached());
    }
  }
}
```

---

## Testing dengan Riverpod

```dart
// test/features/subscription/subscription_provider_test.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockSubscriptionRepository extends Mock implements SubscriptionRepository {}

void main() {
  late MockSubscriptionRepository mockRepository;

  setUp(() {
    mockRepository = MockSubscriptionRepository();
  });

  // Unit test provider
  test('subscriptionListProvider returns list on success', () async {
    when(() => mockRepository.getSubscriptions()).thenAnswer(
      (_) async => Right([fakeSubscription]),
    );

    final container = ProviderContainer(
      overrides: [
        subscriptionRepositoryProvider.overrideWithValue(mockRepository),
      ],
    );
    addTearDown(container.dispose);

    final state = await container.read(subscriptionListProvider.future);
    expect(state, [fakeSubscription]);
  });

  test('subscriptionListProvider returns error on failure', () async {
    when(() => mockRepository.getSubscriptions()).thenAnswer(
      (_) async => const Left(ServerFailure(message: 'Server error')),
    );

    final container = ProviderContainer(
      overrides: [
        subscriptionRepositoryProvider.overrideWithValue(mockRepository),
      ],
    );
    addTearDown(container.dispose);

    expect(
      container.read(subscriptionListProvider.future),
      throwsA(isA<Exception>()),
    );
  });

  // Widget test dengan provider override
  testWidgets('SubscriptionListScreen shows list', (tester) async {
    when(() => mockRepository.getSubscriptions()).thenAnswer(
      (_) async => Right([fakeSubscription]),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          subscriptionRepositoryProvider.overrideWithValue(mockRepository),
        ],
        child: const MaterialApp(home: SubscriptionListScreen()),
      ),
    );

    await tester.pumpAndSettle();
    expect(find.text(fakeSubscription.toolName), findsOneWidget);
  });
}

final fakeSubscription = Subscription(
  id: '1',
  toolName: 'Slack',
  department: 'Engineering',
  renewalDate: DateTime.now().add(const Duration(days: 90)),
  monthlyCost: 12.50,
  status: SubscriptionStatus.active,
);
```
