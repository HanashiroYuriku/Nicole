<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Audit trail written by App\Services\ActivityLogService. Rows are never updated. */
    public function up(): void
    {
        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();
            // Who did it; null for the system or a failed sign-in.
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            // Machine name, e.g. "user.updated"; labels live in the frontend.
            $table->string('action', 50)->index();
            // What it was done to, e.g. App\Models\User #3.
            $table->nullableMorphs('subject');
            $table->string('description');
            // {"old": {...}, "new": {...}}: only the attributes that changed.
            $table->json('properties')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_logs');
    }
};
