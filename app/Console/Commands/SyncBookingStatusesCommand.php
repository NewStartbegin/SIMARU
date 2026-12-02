<?php

namespace App\Console\Commands;

use App\Services\BookingService;
use Illuminate\Console\Command;

class SyncBookingStatusesCommand extends Command
{
    protected $signature = 'simaru:sync-bookings';

    protected $description = 'Update expired pending bookings and completed approved bookings';

    public function handle(BookingService $bookingService): int
    {
        $result = $bookingService->syncStatuses();

        $this->info("Sinkronisasi selesai: {$result['expired']} kedaluwarsa, {$result['completed']} selesai.");

        return self::SUCCESS;
    }
}
