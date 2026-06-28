---
name: supabase-flutter
description: Supabase untuk Flutter — supabase_flutter setup, Riverpod provider untuk SupabaseClient, CRUD dari Flutter, auth state (onAuthStateChange), realtime channel, storage, error handling (PostgrestException, AuthException), dan integrasi dengan Clean Architecture. Load saat project Flutter menggunakan Supabase sebagai backend.
---

# Supabase Flutter Patterns

## Setup

```yaml
# pubspec.yaml
dependencies:
  supabase_flutter: ^2.5.0
```

```dart
// main.dart
import 'package:supabase_flutter/supabase_flutter.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Supabase.initialize(
    url: const String.fromEnvironment('SUPABASE_URL'),
    anonKey: const String.fromEnvironment('SUPABASE_ANON_KEY'),
    // authOptions: const FlutterAuthClientOptions(
    //   authFlowType: AuthFlowType.pkce,
    // ),
  );

  runApp(const ProviderScope(child: MyApp()));
}
```

```bash
# Build dengan env vars
flutter run \
  --dart-define=SUPABASE_URL=https://xxx.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=eyJ...
```

---

## Riverpod Provider

```dart
// core/supabase/supabase_provider.dart
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

part 'supabase_provider.g.dart';

@riverpod
SupabaseClient supabaseClient(SupabaseClientRef ref) {
  return Supabase.instance.client;
}
```

---

## CRUD Operations

```dart
// features/subscription/data/datasources/subscription_supabase_datasource.dart
import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/subscription_model.dart';

abstract class SubscriptionDatasource {
  Future<List<SubscriptionModel>> getAll();
  Future<SubscriptionModel> getById(String id);
  Future<SubscriptionModel> create(Map<String, dynamic> data);
  Future<SubscriptionModel> update(String id, Map<String, dynamic> data);
  Future<void> delete(String id);
}

class SubscriptionSupabaseDatasource implements SubscriptionDatasource {
  SubscriptionSupabaseDatasource(this._client);
  final SupabaseClient _client;

  static const _table = 'subscriptions';

  @override
  Future<List<SubscriptionModel>> getAll() async {
    final data = await _client
        .from(_table)
        .select()
        .order('renewal_date', ascending: true);

    return (data as List)
        .map((e) => SubscriptionModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<SubscriptionModel> getById(String id) async {
    final data = await _client
        .from(_table)
        .select()
        .eq('id', id)
        .single();

    return SubscriptionModel.fromJson(data);
  }

  @override
  Future<SubscriptionModel> create(Map<String, dynamic> data) async {
    final result = await _client
        .from(_table)
        .insert(data)
        .select()
        .single();

    return SubscriptionModel.fromJson(result);
  }

  @override
  Future<SubscriptionModel> update(String id, Map<String, dynamic> data) async {
    final result = await _client
        .from(_table)
        .update(data)
        .eq('id', id)
        .select()
        .single();

    return SubscriptionModel.fromJson(result);
  }

  @override
  Future<void> delete(String id) async {
    await _client.from(_table).delete().eq('id', id);
  }
}
```

### Filters & Query Builders

```dart
// Select dengan filter
final data = await _client
    .from('subscriptions')
    .select('id, tool_name, status, renewal_date')
    .eq('status', 'active')
    .order('renewal_date', ascending: true)
    .limit(10);

// Multiple filters
final data = await _client
    .from('subscriptions')
    .select()
    .inFilter('status', ['active', 'expiring_soon'])
    .gte('monthly_cost', 10)
    .order('renewal_date');

// Search (case-insensitive)
final data = await _client
    .from('subscriptions')
    .select()
    .ilike('tool_name', '%$query%');

// OR filter
final data = await _client
    .from('subscriptions')
    .select()
    .or('tool_name.ilike.%$query%,department.ilike.%$query%');

// Pagination
final data = await _client
    .from('subscriptions')
    .select()
    .range(page * pageSize, (page + 1) * pageSize - 1);

// Count
final response = await _client
    .from('subscriptions')
    .select('*', const FetchOptions(count: CountOption.exact, head: true))
    .eq('status', 'active');
final count = response.count;
```

---

## Riverpod Provider untuk Datasource & Repository

```dart
// features/subscription/data/datasources/subscription_datasource_provider.dart
@riverpod
SubscriptionDatasource subscriptionDatasource(SubscriptionDatasourceRef ref) {
  return SubscriptionSupabaseDatasource(ref.watch(supabaseClientProvider));
}

@riverpod
SubscriptionRepository subscriptionRepository(SubscriptionRepositoryRef ref) {
  return SubscriptionRepositoryImpl(ref.watch(subscriptionDatasourceProvider));
}

// Provider untuk list (dengan filter)
@riverpod
class SubscriptionList extends _$SubscriptionList {
  @override
  Future<List<Subscription>> build() async {
    final repository = ref.watch(subscriptionRepositoryProvider);
    final result = await repository.getAll();
    return result.fold(
      (failure) => throw Exception(failure.message),
      (data) => data,
    );
  }

  Future<void> create(Map<String, dynamic> data) async {
    final repository = ref.read(subscriptionRepositoryProvider);
    final result = await repository.create(data);
    result.fold(
      (failure) => throw Exception(failure.message),
      (_) => ref.invalidateSelf(),
    );
  }

  Future<void> update(String id, Map<String, dynamic> data) async {
    final repository = ref.read(subscriptionRepositoryProvider);
    final result = await repository.update(id, data);
    result.fold(
      (failure) => throw Exception(failure.message),
      (_) => ref.invalidateSelf(),
    );
  }

  Future<void> delete(String id) async {
    final repository = ref.read(subscriptionRepositoryProvider);
    final result = await repository.delete(id);
    result.fold(
      (failure) => throw Exception(failure.message),
      (_) => ref.invalidateSelf(),
    );
  }
}
```

---

## Auth

```dart
// features/auth/data/auth_datasource.dart
class AuthSupabaseDatasource {
  AuthSupabaseDatasource(this._client);
  final SupabaseClient _client;

  SupabaseClient get client => _client;

  Future<AuthResponse> signInWithPassword({
    required String email,
    required String password,
  }) async {
    return _client.auth.signInWithPassword(
      email: email,
      password: password,
    );
  }

  Future<AuthResponse> signUp({
    required String email,
    required String password,
    Map<String, dynamic>? metadata,
  }) async {
    return _client.auth.signUp(
      email: email,
      password: password,
      data: metadata,
    );
  }

  Future<void> signOut() async {
    await _client.auth.signOut();
  }

  User? get currentUser => _client.auth.currentUser;

  Session? get currentSession => _client.auth.currentSession;
}

// Auth State Stream Provider — reaktif terhadap perubahan login status
@riverpod
Stream<AuthState> authState(AuthStateRef ref) {
  return ref.watch(supabaseClientProvider).auth.onAuthStateChange;
}

// Pakai di app root untuk redirect
class MyApp extends ConsumerWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.listen(authStateProvider, (_, next) {
      next.whenData((authState) {
        if (authState.event == AuthChangeEvent.signedIn) {
          context.go('/dashboard');
        } else if (authState.event == AuthChangeEvent.signedOut) {
          context.go('/login');
        }
      });
    });

    return MaterialApp.router(
      routerConfig: appRouter,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
    );
  }
}

// Provider untuk user saat ini
@riverpod
User? currentUser(CurrentUserRef ref) {
  return ref.watch(supabaseClientProvider).auth.currentUser;
}
```

### GoRouter dengan Auth Guard

```dart
final appRouter = GoRouter(
  initialLocation: '/dashboard',
  redirect: (context, state) {
    final container = ProviderScope.containerOf(context);
    final user = container.read(currentUserProvider);
    final isLoginRoute = state.matchedLocation == '/login';

    if (user == null && !isLoginRoute) return '/login';
    if (user != null && isLoginRoute) return '/dashboard';
    return null;
  },
  routes: [
    GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
    ShellRoute(
      builder: (context, state, child) => MainShell(child: child),
      routes: [
        GoRoute(path: '/dashboard', builder: (_, __) => const DashboardScreen()),
        GoRoute(path: '/subscriptions', builder: (_, __) => const SubscriptionListScreen()),
      ],
    ),
  ],
);
```

---

## Realtime

```dart
// Stream Provider — subscribe ke perubahan tabel
@riverpod
Stream<List<Subscription>> subscriptionStream(SubscriptionStreamRef ref) {
  final client = ref.watch(supabaseClientProvider);

  return client
      .from('subscriptions')
      .stream(primaryKey: ['id'])
      .order('renewal_date', ascending: true)
      .map((data) => data
          .map((e) => SubscriptionModel.fromJson(e).toEntity())
          .toList());
}

// Pakai di widget — otomatis rebuild saat ada perubahan di database
class SubscriptionListScreen extends ConsumerWidget {
  const SubscriptionListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final streamState = ref.watch(subscriptionStreamProvider);

    return Scaffold(
      body: streamState.when(
        data: (subscriptions) => SubscriptionListView(items: subscriptions),
        loading: () => const SkeletonList(),
        error: (e, _) => ErrorState(message: e.toString()),
      ),
    );
  }
}

// Manual channel subscription (untuk broadcast / presence)
@riverpod
Stream<Map<String, dynamic>> notificationChannel(NotificationChannelRef ref) {
  final client = ref.watch(supabaseClientProvider);
  late StreamController<Map<String, dynamic>> controller;

  controller = StreamController.broadcast(
    onListen: () {
      client
          .channel('notifications')
          .onBroadcast(event: 'new_notification', callback: (payload) {
            controller.add(payload);
          })
          .subscribe();
    },
    onCancel: () {
      client.removeAllChannels();
    },
  );

  ref.onDispose(() {
    controller.close();
    client.removeAllChannels();
  });

  return controller.stream;
}
```

---

## Storage

```dart
// Upload file dari Flutter
class StorageDatasource {
  StorageDatasource(this._client);
  final SupabaseClient _client;

  Future<String> uploadFile({
    required String bucket,
    required String path,
    required Uint8List bytes,
    String? mimeType,
  }) async {
    await _client.storage.from(bucket).uploadBinary(
      path,
      bytes,
      fileOptions: FileOptions(
        contentType: mimeType,
        upsert: true,
      ),
    );

    return _client.storage.from(bucket).getPublicUrl(path);
  }

  Future<Uint8List> downloadFile({
    required String bucket,
    required String path,
  }) async {
    return _client.storage.from(bucket).downloadPublic(path);
  }

  Future<void> deleteFile({
    required String bucket,
    required String path,
  }) async {
    await _client.storage.from(bucket).remove([path]);
  }

  String getPublicUrl(String bucket, String path) {
    return _client.storage.from(bucket).getPublicUrl(path);
  }
}

// Upload image dari image_picker
Future<String?> pickAndUploadAvatar(String userId) async {
  final picker = ImagePicker();
  final image = await picker.pickImage(
    source: ImageSource.gallery,
    maxWidth: 512,
    maxHeight: 512,
    imageQuality: 80,
  );

  if (image == null) return null;

  final bytes = await image.readAsBytes();
  final ext = image.path.split('.').last;
  final path = 'avatars/$userId.$ext';

  return storageDatasource.uploadFile(
    bucket: 'avatars',
    path: path,
    bytes: bytes,
    mimeType: 'image/$ext',
  );
}
```

---

## Error Handling

```dart
// core/error/supabase_error_handler.dart
import 'package:supabase_flutter/supabase_flutter.dart';
import 'failure.dart';

Failure handleSupabaseError(Object error) {
  if (error is PostgrestException) {
    return switch (error.code) {
      '23505' => ServerFailure(message: 'Data sudah ada (duplikat): ${error.details}'),
      '23503' => ServerFailure(message: 'Data referensi tidak ditemukan.'),
      '42501' => ServerFailure(message: 'Tidak punya izin untuk operasi ini.'),
      'PGRST116' => NotFoundFailure(message: 'Data tidak ditemukan.'),
      _ => ServerFailure(message: error.message),
    };
  }

  if (error is AuthException) {
    return switch (error.statusCode) {
      '400' => ServerFailure(message: 'Email atau password tidak valid.'),
      '422' => ServerFailure(message: 'Format email tidak valid.'),
      _ => UnauthorizedFailure(message: error.message),
    };
  }

  if (error is StorageException) {
    return ServerFailure(message: 'Gagal upload file: ${error.message}');
  }

  return UnknownFailure(message: error.toString());
}

// Pakai di repository
@override
Future<Either<Failure, List<Subscription>>> getAll() async {
  try {
    final data = await _datasource.getAll();
    return Right(data.map((m) => m.toEntity()).toList());
  } on PostgrestException catch (e) {
    return Left(handleSupabaseError(e));
  } on AuthException catch (e) {
    return Left(handleSupabaseError(e));
  } on Exception catch (e) {
    return Left(UnknownFailure(message: e.toString()));
  }
}
```

---

## Environment Setup

```dart
// Gunakan --dart-define untuk secrets (JANGAN hardcode)
// flutter run --dart-define=SUPABASE_URL=xxx --dart-define=SUPABASE_ANON_KEY=xxx

// Akses di kode
const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
const supabaseAnonKey = String.fromEnvironment('SUPABASE_ANON_KEY');

// Atau pakai .env dengan flutter_dotenv
// Tambah assets: [.env] di pubspec.yaml
// await dotenv.load(fileName: '.env');
// env['SUPABASE_URL']!

// launch.json untuk VS Code
{
  "configurations": [
    {
      "name": "Development",
      "request": "launch",
      "type": "dart",
      "args": [
        "--dart-define=SUPABASE_URL=https://xxx.supabase.co",
        "--dart-define=SUPABASE_ANON_KEY=eyJ..."
      ]
    }
  ]
}
```
