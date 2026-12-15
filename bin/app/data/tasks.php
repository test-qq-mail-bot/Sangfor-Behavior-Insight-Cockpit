<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * 任务与 DSL 状态：返回 regedit.conf、DSL 文件清单与自动导入暂存文件。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';

if (!function_exists('badash_data_tasks')) {

function badash_data_tasks($params)
{
    $storeBin = badash_store_root() . '/bin';
    $localBin = dirname(dirname(__DIR__));
    $binDir = is_file($storeBin . '/regedit.conf') ? $storeBin : $localBin;
    $regeditPath = $binDir . '/regedit.conf';
    $regedit = is_file($regeditPath) ? @file_get_contents($regeditPath) : '';

    $dslFiles = array();
    $dslDir = badash_store_root() . '/bin/app/dsl';
    if (!is_dir($dslDir)) {
        $dslDir = $localBin . '/app/dsl';
    }
    $files = @glob($dslDir . '/*.js');
    if (is_array($files)) {
        foreach ($files as $file) {
            $dslFiles[] = array(
                'name' => basename($file),
                'size' => @filesize($file),
                'mtime' => date('Y-m-d H:i:s', @filemtime($file)),
            );
        }
    }

    $spoolDir = badash_store_root() . '/config/import';
    $spoolFiles = array();
    $pending = @glob($spoolDir . '/*.json');
    if (is_array($pending)) {
        foreach ($pending as $file) {
            $spoolFiles[] = basename($file);
        }
    }

    return array(
        'regedit' => is_string($regedit) ? $regedit : '',
        'dsl_dir' => $dslDir,
        'dsl_files' => $dslFiles,
        'import_spool_dir' => $spoolDir,
        'import_spool_files' => $spoolFiles,
    );
}

badash_register('badash_data_tasks', __FILE__);
}
