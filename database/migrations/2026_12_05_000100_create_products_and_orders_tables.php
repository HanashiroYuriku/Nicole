<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Example catalog, orders and stock ledger (Tahap 5). Money is whole rupiah in unsigned integers:
     * no floats, no rounding surprises.
     */
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('sku', 24)->unique();
            $table->string('name', 100);
            // Values of App\Enums\ProductCategory.
            $table->string('category', 20)->index();
            $table->unsignedInteger('price');
            // Running balance of stock_movements (StockService keeps them in step).
            // Null: stock is not tracked (services).
            $table->unsignedInteger('stock')->nullable();
            // Inactive products are hidden from the kiosk. Products are never deleted:
            // old orders keep pointing at them.
            $table->boolean('is_active')->default(true)->index();
            $table->string('image_path')->nullable();
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            // e.g. 20261205-0007: date plus the day's sequence, printed on the receipt.
            $table->string('number', 20)->unique();
            // Values of App\Enums\OrderStatus.
            $table->string('status', 20)->index();
            // Values of App\Enums\PaymentMethod.
            $table->string('payment_method', 20);
            $table->unsignedInteger('item_count');
            $table->unsignedInteger('subtotal');
            $table->unsignedInteger('tax');
            $table->unsignedInteger('total');
            // Cash handed over and change given; for non-cash payments paid = total.
            $table->unsignedInteger('paid_amount')->nullable();
            $table->unsignedInteger('change_amount')->nullable();
            // The tax rate used, so old receipts still show the right percentage.
            $table->decimal('tax_rate', 5, 4)->default(0);
            // The cashier who completed or cancelled the order.
            // The kiosk account that placed it (one per device), and the cashier who closed it.
            $table->foreignId('placed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('handled_at')->nullable();
            $table->timestamps();

            $table->index('created_at');
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            // Copied at checkout: later product edits don't change past orders.
            $table->string('name', 100);
            $table->unsignedInteger('price');
            $table->unsignedInteger('quantity');
            $table->unsignedInteger('line_total');
        });

        // Stock ledger: every change with its reason. Append-only.
        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            // Values of App\Enums\StockMovementType.
            $table->string('type', 20);
            // Signed: + in, - out.
            $table->integer('quantity');
            $table->unsignedInteger('stock_after');
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            // Null for kiosk sales and automatic cancellations.
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('note', 200)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['product_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('products');
    }
};
