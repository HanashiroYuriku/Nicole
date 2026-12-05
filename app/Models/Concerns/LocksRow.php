<?php

namespace App\Models\Concerns;

/**
 * Re-reads the model's row with SELECT ... FOR UPDATE and refreshes its attributes,
 * so the checks and writes that follow see the latest values and no other request
 * can change the row until the transaction ends. Call inside DB::transaction().
 */
trait LocksRow
{
    public function lockRow(): static
    {
        $fresh = static::query()->whereKey($this->getKey())->lockForUpdate()->firstOrFail();

        $this->setRawAttributes($fresh->getAttributes(), true);

        return $this;
    }
}
