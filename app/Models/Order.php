<?php

namespace App\Models;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Concerns\LocksRow;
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
 * @property int|null $paid_amount cash handed over (= total for non-cash)
 * @property int|null $change_amount
 * @property string $tax_rate
 * @property int|null $handled_by
 * @property Carbon|null $handled_at
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class Order extends Model
{
    use LocksRow;

    /** @var list<string> */
    protected $fillable = [
        'number',
        'status',
        'payment_method',
        'item_count',
        'subtotal',
        'tax',
        'total',
        'paid_amount',
        'change_amount',
        'tax_rate',
        'placed_by',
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
            'paid_amount' => 'integer',
            'change_amount' => 'integer',
            'tax_rate' => 'decimal:4',
            'handled_at' => 'datetime',
        ];
    }

    /** @return HasMany<OrderItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * The kiosk account the order came from.
     *
     * @return BelongsTo<User, $this>
     */
    public function placer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'placed_by');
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
