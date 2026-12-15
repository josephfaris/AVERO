<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shipping_zones', function (Blueprint $table) {
            $table->id();
            $table->string('governorate', 80)->unique();
            $table->string('name_ar', 100);
            $table->decimal('shipping_fee', 10, 2)->default(85);
            $table->string('estimated_days', 40)->default('2–4 days');
            $table->string('estimated_days_ar', 60)->default('2–4 أيام');
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();

            $table->index(['is_active', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shipping_zones');
    }
};
