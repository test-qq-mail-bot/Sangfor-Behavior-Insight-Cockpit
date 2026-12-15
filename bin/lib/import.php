<?php
/**
 * 数据导入公共执行逻辑（文档 2.3，api.t_load@custom）。
 */

if (!function_exists('badash_normalize_table')) {

    function badash_normalize_table($table)
    {
        $table = preg_replace('/[^a-zA-Z0-9_.]/', '', (string)$table);
        $table = str_replace('..', '.', $table);
        return trim($table, '.');
    }

    function badash_normalize_import_date($date)
    {
        $date = preg_replace('/[^0-9]/', '', (string)$date);
        if (strlen($date) === 8 && checkdate(intval(substr($date, 4, 2)), intval(substr($date, 6, 2)), intval(substr($date, 0, 4)))) {
            return $date;
        }
        return date('Ymd');
    }

    function badash_import_execute($table, $path, $date, $app)
    {
        $config = array(
            'table' => $table,
            'path' => $path,
            'date' => $date,
            'app' => $app,
        );

        $blob = ldb_require('api.t_load@custom');
        if (!is_object($blob)) {
            badash_error('require api.t_load@custom failed');
            return null;
        }
        $instance = $blob($config);
        if (!is_object($instance)) {
            badash_error('create t_load instance failed: ' . (is_string($instance) ? $instance : ''));
            return null;
        }

        $ret = call_user_func($instance->main, $instance, $config);
        if ($ret) {
            $err = call_user_func($instance->error, $instance);
            badash_error('import failed: ' . $err);
            call_user_func($instance->destroy, $instance);
            return null;
        }
        call_user_func($instance->destroy, $instance);
        badash_info('import ok table=' . $table . ' date=' . $date);

        return array('table' => $table, 'path' => $path, 'date' => $date, 'app' => $app, 'result' => 'ok');
    }
}
