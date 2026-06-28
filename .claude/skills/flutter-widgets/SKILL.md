---
name: flutter-widgets
description: Contoh kode lengkap widget Flutter Material 3 — layout (Column, Row, Stack, ListView, GridView), form (TextField, DropdownMenu, Checkbox, Switch, DatePicker), feedback (SnackBar, Dialog, BottomSheet, CircularProgressIndicator, Shimmer), navigasi (AppBar, BottomNavigationBar, NavigationDrawer, TabBar), dan card/list patterns. Load saat task melibatkan UI, form, dialog, atau layout screen Flutter.
---

# Flutter Widgets — Material 3

## Scaffold & AppBar

```dart
Scaffold(
  appBar: AppBar(
    title: const Text('Subscriptions'),
    centerTitle: false,
    actions: [
      IconButton(
        icon: const Icon(Icons.add),
        tooltip: 'Tambah Subscription',
        onPressed: () => context.push('/subscriptions/add'),
      ),
      IconButton(
        icon: const Icon(Icons.download_outlined),
        tooltip: 'Export CSV',
        onPressed: onExportCsv,
      ),
    ],
  ),
  body: ...,
  floatingActionButton: FloatingActionButton.extended(
    onPressed: () => context.push('/subscriptions/add'),
    icon: const Icon(Icons.add),
    label: const Text('Tambah'),
  ),
)
```

---

## Layout Dasar

```dart
// Column — vertikal
Column(
  crossAxisAlignment: CrossAxisAlignment.start,
  mainAxisSize: MainAxisSize.min,       // wrap konten, bukan full height
  children: [
    const Text('Header'),
    const SizedBox(height: 8),
    const Text('Body'),
  ],
)

// Row — horizontal
Row(
  mainAxisAlignment: MainAxisAlignment.spaceBetween,
  children: [
    const Text('Label'),
    Chip(label: Text(status)),
  ],
)

// Stack — overlapping
Stack(
  alignment: Alignment.bottomRight,
  children: [
    Image.network(imageUrl),
    const Positioned(
      bottom: 8,
      right: 8,
      child: FloatingActionButton.small(onPressed: null, child: Icon(Icons.edit)),
    ),
  ],
)

// Expanded / Flexible
Row(
  children: [
    Expanded(child: TextField(...)),     // ambil sisa ruang
    const SizedBox(width: 8),
    ElevatedButton(onPressed: ..., child: const Text('Cari')),
  ],
)

// Container dengan styling
Container(
  width: double.infinity,
  padding: const EdgeInsets.all(16),
  margin: const EdgeInsets.symmetric(vertical: 8),
  decoration: BoxDecoration(
    color: Theme.of(context).colorScheme.surface,
    borderRadius: BorderRadius.circular(12),
    border: Border.all(color: Theme.of(context).colorScheme.outlineVariant),
    boxShadow: [
      BoxShadow(
        color: Colors.black.withOpacity(0.05),
        blurRadius: 8,
        offset: const Offset(0, 2),
      ),
    ],
  ),
  child: ...,
)
```

---

## List & Grid

```dart
// ListView.builder — untuk list panjang (WAJIB pakai builder, bukan ListView(children:))
ListView.builder(
  itemCount: subscriptions.length,
  itemBuilder: (context, index) {
    final sub = subscriptions[index];
    return SubscriptionCard(subscription: sub);
  },
)

// ListView.separated — dengan divider
ListView.separated(
  itemCount: items.length,
  separatorBuilder: (_, __) => const Divider(height: 1),
  itemBuilder: (context, index) => ListTile(
    title: Text(items[index].name),
    trailing: const Icon(Icons.chevron_right),
    onTap: () => context.push('/detail/${items[index].id}'),
  ),
)

// GridView.builder — untuk grid
GridView.builder(
  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
    crossAxisCount: 2,
    crossAxisSpacing: 12,
    mainAxisSpacing: 12,
    childAspectRatio: 1.2,
  ),
  itemCount: items.length,
  itemBuilder: (context, index) => StatsCard(data: items[index]),
)

// Pull-to-refresh
RefreshIndicator(
  onRefresh: () async => ref.invalidate(subscriptionListProvider),
  child: ListView.builder(...),
)
```

---

## Card

```dart
// Basic card
Card(
  child: Padding(
    padding: const EdgeInsets.all(16),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 4),
        Text(subtitle, style: Theme.of(context).textTheme.bodySmall?.copyWith(
          color: Theme.of(context).colorScheme.onSurfaceVariant,
        )),
      ],
    ),
  ),
)

// Stats card
class StatsCard extends StatelessWidget {
  const StatsCard({
    super.key,
    required this.title,
    required this.value,
    required this.icon,
    this.color,
  });

  final String title;
  final String value;
  final IconData icon;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final cardColor = color ?? scheme.primaryContainer;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(title, style: Theme.of(context).textTheme.labelMedium),
                Icon(icon, size: 20, color: cardColor),
              ],
            ),
            const SizedBox(height: 8),
            Text(value, style: Theme.of(context).textTheme.headlineMedium?.copyWith(
              fontWeight: FontWeight.bold,
            )),
          ],
        ),
      ),
    );
  }
}

// Tap-able card
InkWell(
  onTap: () => context.push('/detail/$id'),
  borderRadius: BorderRadius.circular(12),
  child: Card(child: ...),
)
```

---

## Status Badge

```dart
class StatusBadge extends StatelessWidget {
  const StatusBadge({super.key, required this.status});
  final SubscriptionStatus status;

  @override
  Widget build(BuildContext context) {
    final (label, color) = switch (status) {
      SubscriptionStatus.active       => ('Aktif',           Colors.green),
      SubscriptionStatus.expiringSoon => ('Hampir Berakhir', Colors.orange),
      SubscriptionStatus.expired      => ('Kadaluarsa',      Colors.red),
      SubscriptionStatus.cancelled    => ('Dibatalkan',      Colors.grey),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.12),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withOpacity(0.4)),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: color.shade700,
        ),
      ),
    );
  }
}
```

---

## TextField & Form

```dart
// Form dengan GlobalKey
final _formKey = GlobalKey<FormState>();

Form(
  key: _formKey,
  child: Column(
    children: [
      TextFormField(
        controller: _toolNameController,
        decoration: const InputDecoration(
          labelText: 'Nama Tool',
          hintText: 'contoh: Slack',
          prefixIcon: Icon(Icons.apps),
        ),
        textCapitalization: TextCapitalization.words,
        validator: (value) {
          if (value == null || value.trim().isEmpty) {
            return 'Nama tool wajib diisi';
          }
          return null;
        },
      ),
      const SizedBox(height: 16),

      TextFormField(
        controller: _costController,
        decoration: const InputDecoration(
          labelText: 'Biaya per Bulan (USD)',
          prefixIcon: Icon(Icons.attach_money),
          prefixText: '\$ ',
        ),
        keyboardType: const TextInputType.numberWithOptions(decimal: true),
        inputFormatters: [
          FilteringTextInputFormatter.allow(RegExp(r'^\d+\.?\d{0,2}')),
        ],
        validator: (value) {
          if (value == null || value.isEmpty) return 'Biaya wajib diisi';
          if (double.tryParse(value) == null) return 'Format angka tidak valid';
          return null;
        },
      ),
      const SizedBox(height: 24),

      SizedBox(
        width: double.infinity,
        child: ElevatedButton(
          onPressed: isLoading ? null : _submit,
          child: isLoading
              ? const SizedBox(
                  height: 20,
                  width: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text('Simpan'),
        ),
      ),
    ],
  ),
)

// Validate & submit
void _submit() {
  if (_formKey.currentState?.validate() ?? false) {
    // proses data
  }
}
```

---

## DropdownMenu (Material 3)

```dart
// DropdownMenu — rekomendasi Material 3
DropdownMenu<SubscriptionStatus>(
  label: const Text('Status'),
  width: double.infinity,
  initialSelection: _selectedStatus,
  onSelected: (value) => setState(() => _selectedStatus = value),
  dropdownMenuEntries: SubscriptionStatus.values.map((status) {
    return DropdownMenuEntry(
      value: status,
      label: status.label,
    );
  }).toList(),
)
```

---

## DatePicker

```dart
// Tap untuk buka date picker
TextFormField(
  controller: _dateController,
  readOnly: true,
  decoration: const InputDecoration(
    labelText: 'Tanggal Perpanjangan',
    prefixIcon: Icon(Icons.calendar_today),
    suffixIcon: Icon(Icons.arrow_drop_down),
  ),
  onTap: () async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate ?? DateTime.now(),
      firstDate: DateTime(2020),
      lastDate: DateTime(2030),
      helpText: 'Pilih Tanggal Perpanjangan',
      confirmText: 'Pilih',
      cancelText: 'Batal',
    );
    if (picked != null) {
      setState(() {
        _selectedDate = picked;
        _dateController.text = DateFormat('d MMMM yyyy', 'id').format(picked);
      });
    }
  },
)
```

---

## Checkbox & Switch

```dart
// CheckboxListTile
CheckboxListTile(
  title: const Text('Aktifkan notifikasi'),
  subtitle: const Text('Terima pengingat 7 hari sebelum berakhir'),
  value: _notifEnabled,
  onChanged: (value) => setState(() => _notifEnabled = value ?? false),
  controlAffinity: ListTileControlAffinity.leading,
)

// SwitchListTile
SwitchListTile(
  title: const Text('Auto-renew'),
  value: _autoRenew,
  onChanged: (value) => setState(() => _autoRenew = value),
)
```

---

## Dialog & BottomSheet

```dart
// AlertDialog — konfirmasi hapus
Future<bool?> showDeleteConfirmDialog(BuildContext context, String itemName) {
  return showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text('Hapus Subscription?'),
      content: Text('Hapus "$itemName"? Tindakan ini tidak bisa dibatalkan.'),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context, false),
          child: const Text('Batal'),
        ),
        FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: Theme.of(context).colorScheme.error,
          ),
          onPressed: () => Navigator.pop(context, true),
          child: const Text('Hapus'),
        ),
      ],
    ),
  );
}

// Pakai
final confirmed = await showDeleteConfirmDialog(context, sub.toolName);
if (confirmed == true && context.mounted) {
  ref.read(subscriptionListProvider.notifier).delete(sub.id);
}

// ModalBottomSheet — form tambah/edit
void showSubscriptionForm(BuildContext context, {Subscription? editing}) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,   // penting! agar keyboard tidak overlap form
    useSafeArea: true,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
    ),
    builder: (context) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.9,
      builder: (_, controller) => SubscriptionFormSheet(
        scrollController: controller,
        editing: editing,
      ),
    ),
  );
}
```

---

## SnackBar

```dart
// Helper function
void showSnackBar(BuildContext context, String message, {bool isError = false}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: isError
            ? Theme.of(context).colorScheme.error
            : Theme.of(context).colorScheme.inverseSurface,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        action: isError
            ? null
            : SnackBarAction(label: 'Tutup', onPressed: () {}),
      ),
    );
}

// Pakai
showSnackBar(context, 'Subscription berhasil disimpan');
showSnackBar(context, 'Gagal menyimpan data', isError: true);
```

---

## Loading & Empty State

```dart
// Loading shimmer
class ShimmerList extends StatelessWidget {
  const ShimmerList({super.key, this.itemCount = 5});
  final int itemCount;

  @override
  Widget build(BuildContext context) {
    return ListView.separated(
      itemCount: itemCount,
      separatorBuilder: (_, __) => const SizedBox(height: 8),
      itemBuilder: (_, __) => const _ShimmerCard(),
    );
  }
}

class _ShimmerCard extends StatelessWidget {
  const _ShimmerCard();

  @override
  Widget build(BuildContext context) {
    final baseColor = Theme.of(context).colorScheme.surfaceVariant;
    return Shimmer.fromColors(
      baseColor: baseColor,
      highlightColor: baseColor.withOpacity(0.5),
      child: Card(
        child: SizedBox(height: 80, width: double.infinity),
      ),
    );
  }
}

// Empty state
class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.message,
    this.onAction,
    this.actionLabel,
  });

  final String message;
  final VoidCallback? onAction;
  final String? actionLabel;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.inbox_outlined, size: 64,
                color: Theme.of(context).colorScheme.outlineVariant),
            const SizedBox(height: 16),
            Text(message,
                style: Theme.of(context).textTheme.bodyLarge,
                textAlign: TextAlign.center),
            if (onAction != null) ...[
              const SizedBox(height: 16),
              OutlinedButton(
                onPressed: onAction,
                child: Text(actionLabel ?? 'Coba Lagi'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

// Error state
class ErrorState extends StatelessWidget {
  const ErrorState({super.key, required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.error_outline, size: 64,
                color: Theme.of(context).colorScheme.error),
            const SizedBox(height: 16),
            Text(message, textAlign: TextAlign.center),
            const SizedBox(height: 16),
            FilledButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh),
              label: const Text('Coba Lagi'),
            ),
          ],
        ),
      ),
    );
  }
}
```

---

## Search Bar

```dart
// SearchAnchor — Material 3 search
SearchAnchor(
  builder: (context, controller) => SearchBar(
    controller: controller,
    hintText: 'Cari tool atau departemen...',
    leading: const Icon(Icons.search),
    onTap: () => controller.openView(),
    onChanged: (_) => controller.openView(),
  ),
  suggestionsBuilder: (context, controller) {
    final query = controller.text.toLowerCase();
    final filtered = allSubscriptions
        .where((s) =>
            s.toolName.toLowerCase().contains(query) ||
            s.department.toLowerCase().contains(query))
        .toList();

    if (filtered.isEmpty) {
      return [
        const Center(child: Padding(
          padding: EdgeInsets.all(16),
          child: Text('Tidak ditemukan'),
        )),
      ];
    }

    return filtered.map((sub) => ListTile(
      leading: const Icon(Icons.apps),
      title: Text(sub.toolName),
      subtitle: Text(sub.department),
      onTap: () {
        controller.closeView(sub.toolName);
        context.push('/subscriptions/${sub.id}');
      },
    )).toList();
  },
)
```

---

## TabBar

```dart
class SubscriptionTabsScreen extends StatelessWidget {
  const SubscriptionTabsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Subscriptions'),
          bottom: const TabBar(
            isScrollable: true,
            tabs: [
              Tab(text: 'Semua'),
              Tab(text: 'Aktif'),
              Tab(text: 'Hampir Berakhir'),
              Tab(text: 'Kadaluarsa'),
            ],
          ),
        ),
        body: const TabBarView(
          children: [
            SubscriptionList(filter: null),
            SubscriptionList(filter: SubscriptionStatus.active),
            SubscriptionList(filter: SubscriptionStatus.expiringSoon),
            SubscriptionList(filter: SubscriptionStatus.expired),
          ],
        ),
      ),
    );
  }
}
```
