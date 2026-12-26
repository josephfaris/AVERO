<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('restock_alerts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->string('customer_name', 120)->nullable();
            $table->string('contact', 150);
            $table->string('channel', 20)->default('phone'); // phone | email
            $table->string('size', 40)->nullable();
            $table->timestamp('notified_at')->nullable();
            $table->timestamps();

            $table->index(['product_id', 'contact']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('restock_alerts');
    }
};
