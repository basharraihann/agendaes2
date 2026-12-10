<?php

use App\Http\Controllers\Admin\UnitController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\AgendaLogController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\MeetingController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PushController;
use App\Http\Controllers\TuAgendaController;
use Illuminate\Support\Facades\Route;

// Halaman publik: agenda pimpinan bisa dilihat tanpa login (mis. oleh Pak Ses).
Route::get('/', [DashboardController::class, 'publicBoard'])->name('home');
Route::get('/tv', [DashboardController::class, 'tv'])->name('tv'); // mode layar TV / kiosk

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'create'])->name('login');
    Route::post('/login', [AuthController::class, 'store']);
});

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'destroy'])->name('logout');

    // Foto profil (semua peran)
    Route::put('/profil/nama', [ProfileController::class, 'updateName'])->name('profile.name');
    Route::post('/profil/foto', [ProfileController::class, 'updateAvatar'])->name('profile.avatar');
    Route::post('/profil/avatar', [ProfileController::class, 'chooseDicebear'])->name('profile.dicebear');
    Route::delete('/profil/foto', [ProfileController::class, 'destroyAvatar'])->name('profile.avatar.destroy');


    // Input agenda oleh TU unit
    Route::middleware('role:tu')->prefix('input')->name('tu.')->group(function () {
        Route::redirect('/', '/kalender')->name('index'); // halaman input lama, kini cukup lewat kalender
        Route::post('/agenda', [TuAgendaController::class, 'store'])->name('store');
        Route::post('/agenda/batch', [TuAgendaController::class, 'storeMany'])->name('store-many');
        Route::post('/kantor', [TuAgendaController::class, 'office'])->name('office');
        Route::put('/agenda/{agenda}', [TuAgendaController::class, 'update'])->name('update');
        Route::delete('/agenda/{agenda}', [TuAgendaController::class, 'destroy'])->name('destroy');
    });

    // Push notification (pengingat pagi untuk TU)
    Route::post('/push/subscribe', [PushController::class, 'subscribe'])->name('push.subscribe');
    Route::post('/push/unsubscribe', [PushController::class, 'unsubscribe'])->name('push.unsubscribe');
    Route::post('/push/test', [PushController::class, 'test'])->name('push.test');

    // Riwayat perubahan agenda (TU: unitnya sendiri)
    Route::get('/riwayat', [AgendaLogController::class, 'index'])->name('logs.index');

    // Jadwalkan / batalkan rapat lintas unit (TU Sesmenko & admin)
    Route::middleware('role:sesmenko,admin')->group(function () {
        Route::post('/rapat', [MeetingController::class, 'store'])->name('meetings.store');
        Route::delete('/rapat/{uid}', [MeetingController::class, 'destroy'])->name('meetings.destroy')->whereUuid('uid');
    });

    // Dashboard & kalender: semua peran bisa melihat; hanya TU yang bisa menambah agenda unitnya.
    Route::get('/kalender', [DashboardController::class, 'calendar'])->name('calendar');
    Route::get('/dashboard', [DashboardController::class, 'index'])
        ->name('dashboard');

    // Admin
    Route::middleware('role:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/unit', [UnitController::class, 'index'])->name('units.index');
        Route::post('/unit', [UnitController::class, 'store'])->name('units.store');
        Route::put('/unit/{unit}', [UnitController::class, 'update'])->name('units.update');
        Route::delete('/unit/{unit}', [UnitController::class, 'destroy'])->name('units.destroy');

        Route::get('/akun', [UserController::class, 'index'])->name('users.index');
        Route::post('/akun', [UserController::class, 'store'])->name('users.store');
        Route::put('/akun/{user}', [UserController::class, 'update'])->name('users.update');
        Route::delete('/akun/{user}', [UserController::class, 'destroy'])->name('users.destroy');
    });
});
