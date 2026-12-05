<?php

namespace App\Console\Commands;

use App\Services\StockService;
use Illuminate\Console\Command;

/**
 * Safety net for the stock ledger: every tracked product's stock must equal the sum
 * of its movements. A mismatch means stock was changed outside StockService (a
 * manual SQL edit, an import): fix it with a "Penyesuaian" for the difference.
 */
class CheckStock extends Command
{
    protected $signature = 'stock:check';

    protected $description = 'Cocokkan stok produk dengan riwayat mutasi stok';

    public function handle(): int
    {
        $mismatches = StockService::mismatches();

        if ($mismatches === []) {
            $this->info('Stok cocok dengan riwayat mutasi.');

            return self::SUCCESS;
        }

        $this->error(count($mismatches).' produk tidak cocok:');
        $this->table(['ID', 'SKU', 'Stok', 'Total mutasi'], $mismatches);

        return self::FAILURE;
    }
}
