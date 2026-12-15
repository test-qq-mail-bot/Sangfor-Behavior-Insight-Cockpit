<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * JSON 数据导入为 blob（文档 2.3，api.t_load@custom）。
 * 参数：table 必填，path 必填，date 可选(YYYYMMDD)，app 可选。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/import.php';

if (!function_exists('badash_import')) {

function badash_import($params)
{
    $table = badash_normalize_table(badash_param($params, 'table', ''));
    $path = (string)badash_param($params, 'path', '');
    $date = badash_normalize_import_date(badash_param($params, 'date', date('Ymd')));
    $app = preg_replace('/[^a-z0-9_]/', '', strtolower((string)badash_param($params, 'app', 'cus_insight')));

    if ($table === '' || $path === '') {
        badash_error('import: table and path are required');
        return null;
    }
    return badash_import_execute($table, $path, $date, $app);
}

badash_register('badash_import', __FILE__);
}
