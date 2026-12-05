<?php

namespace App\Models;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Created by App\Actions\Orders\PlaceOrder only: it prices the order on the server.
 *
 * @property int $id
 * @property string $number
 * @property OrderStatus $status
 * @property PaymentMethod $payment_method
 * @property int $item_count
 * @property int $subtotal
 * @property int $tax
 * @property int $total
 * @property string $tax_rate
 * @property int|null $handled_by
 * @property Carbon|null $handled_at
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class Order extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'number',
        'status',
        'payment_method',
        'item_count',
        'subtotal',
        'tax',
        'total',
        'tax_rate',
        'handled_by',
        'handled_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'payment_method' => PaymentMethod::class,
            'item_count' => 'integer',
            'subtotal' => 'integer',
            'tax' => 'integer',
            'total' => 'integer',
            'tax_rate' => 'decimal:4',
            'handled_at' => 'datetime',
        ];
    }

    /** @return HasMany<OrderItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /** @return BelongsTo<User, $this> */
    public function handler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by');
    }

    public function isOpen(): bool
    {
        return $this->status === OrderStatus::Baru;
    }
}
