# Backend Fixes Required for Real-Time Notifications

## 1. OrderCreatedNotification.php — أضف broadcastAs() و broadcastOn()

```php
<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Broadcasting\PrivateChannel;

class OrderCreatedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public $order)
    {
    }

    public function via(object $notifiable): array
    {
        return ['database', 'broadcast'];
    }

    /**
     * FIX 1: يجب أن يُطابق اسم الـ event ما يستمع إليه الـ Frontend
     * Frontend يستمع على: .new-order
     * Laravel يضيف النقطة تلقائياً → broadcastAs يكون 'new-order'
     */
    public function broadcastAs(): string
    {
        return 'new-order';
    }

    /**
     * FIX 2: يحدد الـ Channel الذي يُرسل إليه الـ event
     * يجب أن يكون seller_id (البائع هو من يتلقى الإشعار)
     * Frontend يستمع على: orders.{currentUser.id}
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('orders.' . $this->order->seller_id),
        ];
    }

    public function toBroadcast($notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->payload());
    }

    public function toDatabase($notifiable): array
    {
        return $this->payload();
    }

    private function payload(): array
    {
        return [
            'type'     => 'order_created',
            'order_id' => $this->order->id,
            'buyer'    => [
                'id'   => $this->order->buyer->id,
                'name' => $this->order->buyer->name,
            ],
            'message'  => $this->order->buyer->name . ' placed a new order',
        ];
    }
}
```

---

## 2. routes/channels.php — أضف تفويض الـ Channel

```php
<?php

use Illuminate\Support\Facades\Broadcast;

/*
 * FIX 3: يجب أن يوجد تعريف هذا الـ channel حتى يُسمح للمستخدم بالاشتراك فيه.
 * بدون هذا، يرجع الـ backend 403 عند محاولة الـ frontend الـ authenticate.
 */
Broadcast::channel('orders.{userId}', function ($user, $userId) {
    return (int) $user->id === (int) $userId;
});
```

---

## 3. .env — تأكد من إعدادات الـ Broadcast

```env
BROADCAST_DRIVER=pusher

PUSHER_APP_ID=local-id
PUSHER_APP_KEY=local-key
PUSHER_APP_SECRET=local-secret
PUSHER_APP_CLUSTER=mt1
PUSHER_HOST=127.0.0.1
PUSHER_PORT=6001
PUSHER_SCHEME=http
```

---

## 4. config/broadcasting.php — تأكد من إعداد الـ pusher

```php
'pusher' => [
    'driver' => 'pusher',
    'key'    => env('PUSHER_APP_KEY'),
    'secret' => env('PUSHER_APP_SECRET'),
    'app_id' => env('PUSHER_APP_ID'),
    'options' => [
        'cluster' => env('PUSHER_APP_CLUSTER', 'mt1'),
        'host'    => env('PUSHER_HOST', '127.0.0.1'),
        'port'    => env('PUSHER_PORT', 6001),
        'scheme'  => env('PUSHER_SCHEME', 'http'),
        'useTLS'  => false,
    ],
],
```

---

## 5. إرسال الـ Notification بشكل صحيح

```php
// في الـ Controller عند إنشاء الـ Order
use App\Notifications\OrderCreatedNotification;

$order->seller->notify(new OrderCreatedNotification($order));
// وليس: $order->buyer->notify(...)
// البائع هو من يتلقى الإشعار بأن عنده طلب جديد
```

---

## ملخص التعديلات

| # | الملف | التعديل |
|---|-------|---------|
| 1 | `OrderCreatedNotification.php` | أضف `broadcastAs()` يرجع `'new-order'` |
| 2 | `OrderCreatedNotification.php` | أضف `broadcastOn()` يرجع `PrivateChannel('orders.' . seller_id)` |
| 3 | `routes/channels.php` | أضف `Broadcast::channel('orders.{userId}', ...)` |
| 4 | `.env` | تأكد من `BROADCAST_DRIVER=pusher` |
| 5 | Controller | أرسل الـ notification للـ `seller` وليس الـ `buyer` |
