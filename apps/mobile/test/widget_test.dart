import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:hajjtrack_mobile/main.dart';

void main() {
  testWidgets('shows login screen without a saved session', (tester) async {
    SharedPreferences.setMockInitialValues({});

    await tester.pumpWidget(const HajjTrackApp());
    await tester.pumpAndSettle();

    expect(find.text('Masuk Akun Jamaah'), findsOneWidget);
    expect(find.text('MASUK'), findsOneWidget);
  });
}
