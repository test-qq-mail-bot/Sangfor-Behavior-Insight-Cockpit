<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");
/**
 * SQL 调试工作台（只读）：支持 SELECT / EXPLAIN / DESC。
 */

require_once dirname(dirname(__DIR__)) . '/lib/common.php';
require_once dirname(dirname(__DIR__)) . '/lib/endpoint.php';
require_once dirname(dirname(__DIR__)) . '/lib/tables.php';

if (!function_exists('badash_meta_query')) {

function badash_meta_query($params)
{
    $mode = badash_allowed(badash_param($params, 'mode', 'query'), array('query', 'explain', 'desc'), 'query');
    $started = microtime(true);

    if ($mode === 'desc') {
        $table = (string)badash_param($params, 'table', '');
        if ($table === '' || !badash_table_exists($table)) {
            badash_error('query: unknown table ' . $table);
            return null;
        }
        $tables = badash_tables();
        $periods = $tables[$table]['periods'];
        $period = badash_allowed(badash_param($params, 'period', $periods[0]), $periods, $periods[0]);
        list($start, $end) = badash_date_range($params);
        $dates = array_values(array_unique(array($end, $start, date('Ymd'))));

        $root = rtrim(str_replace('\\', '/', badash_root()), '/') . '/';
        $dirs = @glob($root . '[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]', GLOB_ONLYDIR);
        if (is_array($dirs)) {
            rsort($dirs);
            foreach ($dirs as $dir) {
                $dates[] = basename($dir);
            }
        }
        $dates = array_values(array_unique($dates));
        foreach ($dates as $date) {
            $files = @glob($root . $date . '/midtable/' . $table . '/' . $period . '/*/schema');
            if (!is_array($files)) {
                continue;
            }
            foreach ($files as $file) {
                if (!@is_readable($file)) {
                    continue;
                }
                $schema = json_decode(@file_get_contents($file), true);
                if (!is_array($schema)) {
                    continue;
                }
                $rows = array();
                foreach ($schema as $name => $info) {
                    if (is_array($info)) {
                        $rows[] = array(
                            'name' => $name,
                            'type' => isset($info['type']) ? $info['type'] : '',
                            'params' => isset($info['params']) ? $info['params'] : '',
                        );
                    } else {
                        $rows[] = array('name' => $name, 'type' => (string)$info, 'params' => '');
                    }
                }
                if (count($rows) > 0) {
                    return array(
                        'mode' => $mode,
                        'sql' => 'desc ' . $date . ':midtable:' . $table . ':' . $period,
                        'rows' => $rows,
                        'row_count' => count($rows),
                        'elapsed_ms' => (int)round((microtime(true) - $started) * 1000),
                    );
                }
            }
        }

        $ret = null;
        foreach ($dates as $date) {
            $ret = badash_sql(
                badash_query_id('meta_desc', array($table, $period, $date)),
                'desc ' . $date . ':midtable:' . $table . ':' . $period,
                false,
                array()
            );
            if ($ret !== null) {
                break;
            }
        }
        if ($ret === null) {
            return null;
        }
        $elapsed = (int)round((microtime(true) - $started) * 1000);
        if (is_string($ret)) {
            $decoded = json_decode($ret, true);
            if ($decoded === null) {
                return array('mode' => $mode, 'raw' => $ret, 'elapsed_ms' => $elapsed);
            }
            $ret = $decoded;
        }
        $rows = array();
        $isList = true;
        if (is_array($ret)) {
            foreach (array_keys($ret) as $key) {
                if (!is_int($key)) {
                    $isList = false;
                    break;
                }
            }
        }
        if (!$isList && is_array($ret)) {
            foreach ($ret as $name => $info) {
                if (!is_array($info)) {
                    $rows[] = array('name' => $name, 'type' => (string)$info, 'params' => '');
                } else {
                    $rows[] = array(
                        'name' => $name,
                        'type' => isset($info['type']) ? $info['type'] : '',
                        'params' => isset($info['params']) ? $info['params'] : '',
                    );
                }
            }
        } else {
            $rows = badash_rows($ret);
        }
        return array(
            'mode' => $mode,
            'sql' => 'desc ' . $end . ':midtable:' . $table . ':' . $period,
            'rows' => $rows,
            'row_count' => count($rows),
            'elapsed_ms' => $elapsed,
        );
    }

    $sql = trim((string)badash_param($params, 'sql', ''));
    if ($sql === '') {
        badash_error('query: sql is required');
        return null;
    }
    if (strlen($sql) > 4096) {
        badash_error('query: sql is too long');
        return null;
    }
    if (strpos($sql, ';') !== false) {
        badash_error('query: multiple statements are not allowed');
        return null;
    }
    if (!preg_match('/^\s*(select|explain|desc|describe)\b/i', $sql)) {
        badash_error('query: only select/explain/desc are allowed');
        return null;
    }
    if (preg_match('/\b(insert|update|delete|drop|alter|create|truncate|replace|grant|revoke|attach|detach|outfile|dumpfile|load_file)\b/i', $sql)) {
        badash_error('query: write or dangerous statement is not allowed');
        return null;
    }

    if ($mode === 'explain' && !preg_match('/^\s*explain\b/i', $sql)) {
        $sql = 'explain ' . $sql;
    }
    if (preg_match('/^\s*select\b/i', $sql) && strpos($sql, 'midtable/') !== false && stripos($sql, 'COLLECT:') === false) {
        $sql = preg_replace('/^(\s*select)\b/i', '$1 /* COLLECT:collector.date@core */', $sql, 1);
    }

    $ret = badash_sql(badash_query_id('meta_query', array($sql)), $sql, false, array());
    if ($ret === null) {
        return null;
    }
    $elapsed = (int)round((microtime(true) - $started) * 1000);
    if (is_string($ret)) {
        $decoded = json_decode($ret, true);
        if ($decoded === null) {
            return array('mode' => $mode, 'sql' => $sql, 'raw' => $ret, 'elapsed_ms' => $elapsed);
        }
        $ret = $decoded;
    }
    $rows = badash_rows($ret);
    $columns = array();
    if (count($rows) > 0) {
        foreach ($rows[0] as $key => $value) {
            if ($key === '$ID') {
                continue;
            }
            $isNumber = true;
            foreach ($rows as $row) {
                if (!isset($row[$key]) || !is_numeric($row[$key])) {
                    $isNumber = false;
                    break;
                }
            }
            $columns[] = array('name' => $key, 'type' => $isNumber ? 'number' : 'string');
        }
    }
    return array(
        'mode' => $mode,
        'sql' => $sql,
        'rows' => $rows,
        'columns' => $columns,
        'row_count' => count($rows),
        'elapsed_ms' => $elapsed,
    );
}

badash_register('badash_meta_query', __FILE__);
}
