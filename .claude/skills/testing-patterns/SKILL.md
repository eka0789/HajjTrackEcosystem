---
name: testing-patterns
description: Load skill ini saat membuat atau memperbaiki test: unit test, integration test, API test, E2E test, atau saat ada kata test, spec, coverage, TDD, pytest, PHPUnit, Playwright, Testing Library. Berisi pola testing standar perusahaan untuk Django, Laravel, dan React.
---

# Testing Patterns — Company Standards

## Prinsip Testing

### Behavior-Driven (Given-When-Then)
Setiap test harus mengikuti pola:
- **Given**: setup kondisi awal
- **When**: lakukan aksi yang ditest
- **Then**: verifikasi hasil

### Aturan Wajib
- Test harus validate **behavior**, bukan implementation detail
- Setiap test harus **executable secara isolated** — tidak boleh bergantung pada test lain
- Gunakan stable selectors: `data-testid`, bukan CSS class atau XPath
- ❌ DILARANG `time.sleep()` atau `setTimeout` — gunakan condition-based waiting
- ❌ DILARANG skip behavior atau inject state langsung ke database untuk shortcut

### data-testid
Lihat skill `html-standards` untuk konvensi data-testid lengkap.
Semua elemen interaktif WAJIB punya `data-testid`.

## Django Testing (pytest)

```python
# tests/test_services/test_order_service.py
import pytest
from apps.orders.factories import OrderFactory, UserFactory
from apps.orders.services.order_service import OrderService
from apps.orders.services.exceptions import InvalidOrderStateError

@pytest.fixture
def user():
    return UserFactory()

@pytest.mark.django_db
class TestOrderServiceCreate:
    def test_create_order_success(self, user):
        # Given: valid order data
        data = {"product_id": 1, "quantity": 2, "total": 50000}

        # When: creating an order
        order = OrderService.create(data=data, user=user)

        # Then: order is created with correct data
        assert order.user == user
        assert order.total == 50000
        assert order.status == "pending"

    def test_create_order_insufficient_stock(self, user):
        # Given: product with zero stock
        data = {"product_id": 99, "quantity": 100, "total": 50000}

        # When/Then: creating order raises error
        with pytest.raises(InsufficientStockError):
            OrderService.create(data=data, user=user)
```

```python
# tests/test_views/test_order_views.py
import pytest
from django.test import Client
from apps.orders.factories import UserFactory, OrderFactory

@pytest.fixture
def authenticated_client():
    user = UserFactory()
    client = Client()
    client.force_login(user)
    return client, user

@pytest.mark.django_db
class TestOrderListView:
    def test_authenticated_user_can_view_orders(self, authenticated_client):
        # Given: authenticated user with orders
        client, user = authenticated_client
        OrderFactory.create_batch(3, user=user)

        # When: requesting order list
        response = client.get("/orders/")

        # Then: returns 200 with orders
        assert response.status_code == 200
        assert len(response.context["orders"]) == 3

    def test_unauthenticated_user_gets_403(self):
        # Given: unauthenticated client
        client = Client()

        # When: requesting order list
        response = client.get("/orders/")

        # Then: returns 403
        assert response.status_code == 403
```

```python
# Factory pattern dengan factory_boy
import factory
from apps.users.models import User

class UserFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = User

    email = factory.Sequence(lambda n: f"user{n}@example.com")
    first_name = factory.Faker("first_name")
    last_name = factory.Faker("last_name")
    is_active = True

    @classmethod
    def _create(cls, model_class, *args, **kwargs):
        password = kwargs.pop("password", "TestPass123!")
        user = super()._create(model_class, *args, **kwargs)
        user.set_password(password)
        user.save()
        return user
```

## Laravel Testing (PHPUnit / Pest)

```php
// tests/Feature/Auth/LoginTest.php
use App\Models\User;

test('user can login with correct credentials', function () {
    // Given: a user with known password
    $user = User::factory()->create([
        'password' => bcrypt('password123'),
    ]);

    // When: attempting login
    $response = $this->postJson('/api/v1/login', [
        'email'    => $user->email,
        'password' => 'password123',
    ]);

    // Then: returns token and user data
    $response
        ->assertStatus(200)
        ->assertJsonStructure(['data' => ['token', 'user']]);
});

test('login fails with wrong password', function () {
    // Given: a user
    $user = User::factory()->create();

    // When/Then: login with wrong password returns 401
    $this->postJson('/api/v1/login', [
        'email'    => $user->email,
        'password' => 'wrongpassword',
    ])->assertStatus(401);
});

test('unauthenticated user cannot access protected route', function () {
    // When/Then: accessing without auth returns 401
    $this->getJson('/api/v1/orders')->assertStatus(401);
});
```

## React Testing (Vitest + Testing Library)

```typescript
// components/__tests__/LoginForm.test.tsx
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LoginForm } from "../LoginForm";

describe("LoginForm", () => {
  it("menampilkan error jika email kosong", async () => {
    // Given: rendered login form
    render(<LoginForm onSubmit={vi.fn()} />);

    // When: clicking submit without filling email
    fireEvent.click(screen.getByTestId("login-btn-submit"));

    // Then: shows email required error
    await waitFor(() => {
      expect(screen.getByText(/email wajib diisi/i)).toBeInTheDocument();
    });
  });

  it("memanggil onSubmit dengan data yang benar", async () => {
    // Given: rendered login form with mock handler
    const onSubmit = vi.fn();
    render(<LoginForm onSubmit={onSubmit} />);

    // When: filling form and submitting
    fireEvent.change(screen.getByTestId("login-input-email"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByTestId("login-input-password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByTestId("login-btn-submit"));

    // Then: onSubmit called with correct data
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        email: "user@example.com",
        password: "password123",
      });
    });
  });
});
```

## Python Testing (pytest — non-Django)

```python
# tests/test_services/test_user_service.py
import pytest
from unittest.mock import MagicMock
from app.services.user_service import UserService
from app.services.exceptions import NotFoundError

@pytest.fixture
def mock_repo():
    return MagicMock()

class TestUserServiceGet:
    def test_get_user_success(self, mock_repo):
        # Given: repo returns user
        mock_repo.get_by_id.return_value = {"id": 1, "name": "John"}

        # When: getting user
        service = UserService(repo=mock_repo)
        user = service.get(user_id=1)

        # Then: returns user data
        assert user["name"] == "John"
        mock_repo.get_by_id.assert_called_once_with(1)

    def test_get_user_not_found(self, mock_repo):
        # Given: repo returns None
        mock_repo.get_by_id.return_value = None

        # When/Then: raises NotFoundError
        service = UserService(repo=mock_repo)
        with pytest.raises(NotFoundError):
            service.get(user_id=999)
```

## PHP Testing (PHPUnit — non-Laravel)

```php
// tests/Unit/UserServiceTest.php
use PHPUnit\Framework\TestCase;

class UserServiceTest extends TestCase
{
    public function test_create_user_success(): void
    {
        // Given: mock repository
        $repo = $this->createMock(UserRepository::class);
        $repo->method('save')->willReturn(new User(id: 1, name: 'John'));

        // When: creating user
        $service = new UserService($repo);
        $user = $service->create(['name' => 'John', 'email' => 'john@example.com']);

        // Then: user is created
        $this->assertEquals('John', $user->name);
    }

    public function test_create_user_duplicate_email_throws(): void
    {
        // Given: repo throws on duplicate
        $repo = $this->createMock(UserRepository::class);
        $repo->method('save')->willThrowException(new DuplicateEntryException());

        // When/Then: creating user throws
        $this->expectException(DuplicateEntryException::class);
        $service = new UserService($repo);
        $service->create(['name' => 'John', 'email' => 'existing@example.com']);
    }
}
```

## Next.js API Route Testing (Vitest)

```typescript
// tests/api/users.test.ts
import { describe, it, expect, vi } from "vitest";
import { GET, POST } from "@/app/api/users/route";
import { NextRequest } from "next/server";

describe("GET /api/users", () => {
  it("returns users list", async () => {
    // Given: request to users endpoint
    const request = new NextRequest("http://localhost:3000/api/users");

    // When: calling GET handler
    const response = await GET(request);
    const body = await response.json();

    // Then: returns 200 with data
    expect(response.status).toBe(200);
    expect(body.data).toBeDefined();
  });
});

describe("POST /api/users", () => {
  it("validates required fields", async () => {
    // Given: request with empty body
    const request = new NextRequest("http://localhost:3000/api/users", {
      method: "POST",
      body: JSON.stringify({}),
    });

    // When: calling POST handler
    const response = await POST(request);

    // Then: returns 400 with validation errors
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.errors).toBeDefined();
  });
});
```

## Coverage Target
- Unit tests: minimal **80%** coverage untuk kode baru
- API endpoints: **100%** endpoint harus punya test
- Critical paths (auth, payment): **100%** coverage
