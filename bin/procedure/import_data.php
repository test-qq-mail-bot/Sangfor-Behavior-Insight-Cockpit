<?php
/**
 * 自动导入过程：扫描 <store>/cus_insight/config/import/*.json 并调用 t_load 导入。
 * 文件名约定：<table>.json 或 <table>@YYYYMMDD.json（table 支持点号多级路径）。
 * 成功后移动到 done/，失败移动到 failed/。
 */

require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
require_once dirname(__DIR__) . '/lib/common.php';
require_once dirname(__DIR__) . '/lib/import.php';

call_user_func(function () {

    $main = function ($object) {
        $base = badash_store_root() . '/config/import';
        if (!is_dir($base)) {
            @mkdir($base, 0775, true);
        }
        $files = @glob($base . '/*.json');
        if (!is_array($files) || count($files) === 0) {
            return 0;
        }
        $doneDir = $base . '/done';
        $failedDir = $base . '/failed';
        if (!is_dir($doneDir)) {
            @mkdir($doneDir, 0775, true);
        }
        if (!is_dir($failedDir)) {
            @mkdir($failedDir, 0775, true);
        }

        $processed = 0;
        $failed = 0;
        foreach ($files as $file) {
            if ($processed >= 20) {
                break;
            }
            $name = basename($file);
            if (!preg_match('/^([a-zA-Z0-9_.]+?)(?:@([0-9]{8}))?\.json$/', $name, $match)) {
                badash_error('auto import: invalid file name ' . $name);
                @rename($file, $failedDir . '/' . $name . '.' . time());
                $failed++;
                continue;
            }
            $table = badash_normalize_table($match[1]);
            $date = badash_normalize_import_date(isset($match[2]) && $match[2] !== '' ? $match[2] : date('Ymd'));
            $result = badash_import_execute($table, $file, $date, 'cus_insight');
            $processed++;
            if ($result === null) {
                badash_error('auto import: failed ' . $name);
                @rename($file, $failedDir . '/' . $name . '.' . time());
                $failed++;
            } else {
                badash_info('auto import: ok ' . $name);
                @rename($file, $doneDir . '/' . $name . '.' . time());
            }
        }
        if ($failed > 0) {
            $object->lasterr = 'auto import failed files: ' . $failed;
        }
        return 0;
    };

    $error = function ($object) {
        return isset($object->lasterr) ? $object->lasterr : '';
    };

    $destroy = function ($object) {
    };

    $constructor = function ($context) use (&$main, &$error, &$destroy) {
        return (object)array(
            'main' => $main,
            'error' => $error,
            'destroy' => $destroy,
            'lasterr' => null,
            'context' => $context,
        );
    };

    ldb_register(__FILE__, $constructor);
});
