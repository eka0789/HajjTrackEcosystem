---
name: flutter-patterns
description: Load skill ini saat membuat atau memperbaiki fitur Flutter — arsitektur Clean Architecture, GoRouter, Riverpod, Dart conventions, folder structure, error handling, dan pola umum. Wajib load di awal setiap task Flutter. Load flutter-widgets untuk contoh widget lengkap, flutter-state-data untuk Riverpod + API.
---

# Flutter Patterns — Standar Arsitektur & Konvensi

## Aturan Utama: Flutter-first

- **const** di semua widget yang tidak berubah — WAJIB, bukan opsional
- **Widget extraction** — widget >50 baris atau widget yang duplikat → pecah ke file/class baru
- **Riverpod** untuk semua state lintas widget — tidak ada `setState` kecuali local UI state murni
- **GoRouter** untuk semua navigasi — tidak ada `Navigator.push` langsung
- **Clean Architecture** — data / domain / presentation layer terpisah

---

## Dart Conventions

```dart
// Naming
class UserProfileScreen extends StatelessWidget {}   // class: PascalCase
const String apiBaseUrl = 'https://api.example.com'; // const: camelCase
void fetchUserData() {}                               // function: camelCase
final userId = 'abc123';                              // variable: camelCase
static const double cardBorderRadius = 12.0;         // constant: camelCase

// Types — SELALU deklarasi explicit di public API
String getUserName(String userId) { ... }       // ✅
getUserName(userId) { ... }                     // ❌ — tipe tidak jelas

// Null safety
String? nullableName;                           // nullable: tambah ?
String nonNullName = 'default';                 // non-null: value wajib
name ?? 'fallback';                             // null coalescing
name?.length;                                   // null-aware access
// HINDARI ! kecuali sudah terbukti non-null
name!.length;                                   // ❌ — risiko null exception

// Async/Await — selalu pakai dibanding .then()
Future<User> getUser(String id) async {
  final response = await dio.get('/users/$id');
  return User.fromJson(response.data);
}

// const constructor — WAJIB untuk widget stateless
class StatusBadge extends StatelessWidget {
  const StatusBadge({super.key, required this.status});  // ✅ const + super.key
  final String status;
  ...
}
```

---

## Clean Architecture — 3 Layer

```
Presentation (UI)
  ↓ calls
Domain (Business Logic)
  ↓ calls
Data (External/API)
```

### Data Layer

```dart
// Model — Freezed + json_serializable
@freezed
class SubscriptionModel with _$SubscriptionModel {
  const factory SubscriptionModel({
    required String id,
    required String toolName,
    required String department,
    required String renewalDate,
    required double monthlyCost,
    required String status,
    String? notes,
  }) = _SubscriptionModel;

  factory SubscriptionModel.fromJson(Map<String, dynamic> json) =>
      _$SubscriptionModelFromJson(json);
}

// RemoteDatasource
abstract class SubscriptionRemoteDatasource {
  Future<List<SubscriptionModel>> getSubscriptions();
  Future<SubscriptionModel> createSubscription(SubscriptionModel data);
  Future<SubscriptionModel> updateSubscription(String id, SubscriptionModel data);
  Future<void> deleteSubscription(String id);
}

class SubscriptionRemoteDatasourceImpl implements SubscriptionRemoteDatasource {
  SubscriptionRemoteDatasourceImpl(this._dio);
  final Dio _dio;

  @override
  Future<List<SubscriptionModel>> getSubscriptions() async {
    final response = await _dio.get('/subscriptions');
    return (response.data as List)
        .map((e) => SubscriptionModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}

// Repository Implementation
class SubscriptionRepositoryImpl implements SubscriptionRepository {
  SubscriptionRepositoryImpl(this._datasource);
  final SubscriptionRemoteDatasource _datasource;

  @override
  Future<Either<Failure, List<Subscription>>> getSubscriptions() async {
    try {
      final models = await _datasource.getSubscriptions();
      return Right(models.map((m) => m.toEntity()).toList());
    } on DioException catch (e) {
      return Left(ServerFailure(message: e.message ?? 'Server error'));
    } on Exception catch (e) {
      return Left(UnknownFailure(message: e.toString()));
    }
  }
}
```

### Domain Layer

```dart
// Entity — Freezed (murni Dart, tidak tahu tentang JSON/network)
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
}

enum SubscriptionStatus { active, expiringSoon, expired, cancelled }

// Repository Interface (abstract)
abstract class SubscriptionRepository {
  Future<Either<Failure, List<Subscription>>> getSubscriptions();
  Future<Either<Failure, Subscription>> createSubscription(Subscription data);
  Future<Either<Failure, Subscription>> updateSubscription(Subscription data);
  Future<Either<Failure, void>> deleteSubscription(String id);
}

// Failure types
abstract class Failure {
  const Failure({required this.message});
  final String message;
}
class ServerFailure extends Failure {
  const ServerFailure({required super.message});
}
class NetworkFailure extends Failure {
  const NetworkFailure({required super.message});
}
class UnknownFailure extends Failure {
  const UnknownFailure({required super.message});
}
```

### Presentation Layer

```dart
// Screen — ConsumerWidget untuk akses provider
class SubscriptionListScreen extends ConsumerWidget {
  const SubscriptionListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(subscriptionListProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Subscriptions')),
      body: state.when(
        data: (subscriptions) => SubscriptionListView(items: subscriptions),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => ErrorView(message: error.toString(), onRetry: () {
          ref.invalidate(subscriptionListProvider);
        }),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => context.push('/subscriptions/add'),
        child: const Icon(Icons.add),
      ),
    );
  }
}
```

---

## GoRouter — Navigasi

```dart
// app_router.dart
import 'package:go_router/go_router.dart';

final appRouter = GoRouter(
  initialLocation: '/dashboard',
  routes: [
    GoRoute(
      path: '/dashboard',
      name: 'dashboard',
      builder: (context, state) => const DashboardScreen(),
    ),
    GoRoute(
      path: '/subscriptions',
      name: 'subscriptions',
      builder: (context, state) => const SubscriptionListScreen(),
      routes: [
        GoRoute(
          path: 'add',
          name: 'subscription-add',
          builder: (context, state) => const SubscriptionFormScreen(),
        ),
        GoRoute(
          path: ':id',
          name: 'subscription-detail',
          builder: (context, state) {
            final id = state.pathParameters['id']!;
            return SubscriptionDetailScreen(id: id);
          },
          routes: [
            GoRoute(
              path: 'edit',
              name: 'subscription-edit',
              builder: (context, state) {
                final id = state.pathParameters['id']!;
                return SubscriptionFormScreen(editId: id);
              },
            ),
          ],
        ),
      ],
    ),
  ],
  errorBuilder: (context, state) => const NotFoundScreen(),
);

// Navigasi dari widget
context.push('/subscriptions');           // push ke stack
context.go('/dashboard');                 // replace stack
context.pop();                            // back
context.goNamed('subscription-detail', pathParameters: {'id': sub.id});
context.pushNamed('subscription-add');
```

### ShellRoute (Bottom Navigation)

```dart
ShellRoute(
  builder: (context, state, child) => MainShell(child: child),
  routes: [
    GoRoute(path: '/dashboard', builder: (_, __) => const DashboardScreen()),
    GoRoute(path: '/subscriptions', builder: (_, __) => const SubscriptionListScreen()),
    GoRoute(path: '/settings', builder: (_, __) => const SettingsScreen()),
  ],
)

// MainShell
class MainShell extends StatelessWidget {
  const MainShell({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex(context),
        onDestinationSelected: (index) => _onTap(context, index),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.dashboard), label: 'Dashboard'),
          NavigationDestination(icon: Icon(Icons.list), label: 'Subscriptions'),
          NavigationDestination(icon: Icon(Icons.settings), label: 'Settings'),
        ],
      ),
    );
  }

  int _selectedIndex(BuildContext context) {
    final location = GoRouterState.of(context).matchedLocation;
    if (location.startsWith('/dashboard')) return 0;
    if (location.startsWith('/subscriptions')) return 1;
    if (location.startsWith('/settings')) return 2;
    return 0;
  }

  void _onTap(BuildContext context, int index) {
    switch (index) {
      case 0: context.go('/dashboard');
      case 1: context.go('/subscriptions');
      case 2: context.go('/settings');
    }
  }
}
```

---

## App Entry Point

```dart
// main.dart
void main() {
  runApp(const ProviderScope(child: MyApp()));  // ProviderScope di paling luar
}

// app.dart
class MyApp extends ConsumerWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp.router(
      title: 'SubTracker',
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: ThemeMode.system,
      routerConfig: appRouter,
    );
  }
}
```

---

## Theming — AppTheme

```dart
// core/theme/app_theme.dart
class AppTheme {
  static ThemeData get light => ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(
      seedColor: const Color(0xFF4F46E5),  // indigo
    ),
    cardTheme: CardTheme(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: Colors.grey.shade200),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.grey.shade50,
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
    ),
  );

  static ThemeData get dark => ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(
      seedColor: const Color(0xFF4F46E5),
      brightness: Brightness.dark,
    ),
  );
}

// Pakai theme di widget
final colorScheme = Theme.of(context).colorScheme;
final textTheme = Theme.of(context).textTheme;

// ✅ Gunakan theme color, bukan hardcode
Text('Title', style: textTheme.titleMedium)
Container(color: colorScheme.surface)
Icon(Icons.add, color: colorScheme.primary)

// ❌ Hardcode warna
Container(color: Colors.blue)
Text('Title', style: TextStyle(color: Colors.black87))
```

---

## Dependency Injection (Riverpod Providers)

```dart
// core/network/dio_provider.dart
@riverpod
Dio dio(DioRef ref) {
  final dio = Dio(BaseOptions(
    baseUrl: const String.fromEnvironment('API_BASE_URL', defaultValue: 'https://api.example.com'),
    connectTimeout: const Duration(seconds: 10),
    receiveTimeout: const Duration(seconds: 10),
  ));
  dio.interceptors.add(LogInterceptor(responseBody: true));
  return dio;
}

// features/subscription/data/datasources/subscription_remote_datasource_provider.dart
@riverpod
SubscriptionRemoteDatasource subscriptionRemoteDatasource(SubscriptionRemoteDatasourceRef ref) {
  return SubscriptionRemoteDatasourceImpl(ref.watch(dioProvider));
}

@riverpod
SubscriptionRepository subscriptionRepository(SubscriptionRepositoryRef ref) {
  return SubscriptionRepositoryImpl(ref.watch(subscriptionRemoteDatasourceProvider));
}
```

---

## Context Mounted Check (WAJIB setelah async)

```dart
// ❌ Berbahaya — context mungkin sudah tidak mounted
Future<void> _submit() async {
  await someAsyncCall();
  Navigator.pop(context);  // bisa crash kalau widget sudah dispose
}

// ✅ Aman — cek mounted dulu
Future<void> _submit() async {
  await someAsyncCall();
  if (!mounted) return;
  if (context.mounted) context.pop();
}
```
