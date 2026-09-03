import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:hajjtrack_mobile/main.dart';

void main() {
  testWidgets('shows splash screen and transitions to login screen', (tester) async {
    SharedPreferences.setMockInitialValues({});

    await tester.pumpWidget(const HajjTrackApp());
    expect(find.text('HAJJTRACK'), findsOneWidget);
    expect(find.text('SMART PILGRIM ECOSYSTEM'), findsOneWidget);

    // Fast-forward animation & timer to complete splash transition
    await tester.pump(const Duration(seconds: 4));
    await tester.pumpAndSettle();

    expect(find.text('Masuk Akun Jamaah'), findsOneWidget);
    expect(find.text('MASUK'), findsOneWidget);
  });
}
