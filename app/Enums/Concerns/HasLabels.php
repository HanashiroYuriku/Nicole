<?php

namespace App\Enums\Concerns;

/**
 * values() and labels() for a string-backed enum with a label() method, for
 * validation whitelists (ListQuery filters) and export headers.
 */
trait HasLabels
{
    abstract public function label(): string;

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /** @return array<string, string> value => label */
    public static function labels(): array
    {
        $labels = [];
        foreach (self::cases() as $case) {
            $labels[$case->value] = $case->label();
        }

        return $labels;
    }
}
