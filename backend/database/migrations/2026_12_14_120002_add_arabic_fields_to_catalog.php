<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->string('name_ar', 120)->nullable()->after('name');
            $table->text('description_ar')->nullable()->after('description');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->string('name_ar', 180)->nullable()->after('name');
            $table->string('subtitle_ar', 240)->nullable()->after('subtitle');
            $table->text('description_ar')->nullable()->after('description');
            $table->text('fabric_care_ar')->nullable()->after('fabric_care');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['name_ar', 'subtitle_ar', 'description_ar', 'fabric_care_ar']);
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn(['name_ar', 'description_ar']);
        });
    }
};
