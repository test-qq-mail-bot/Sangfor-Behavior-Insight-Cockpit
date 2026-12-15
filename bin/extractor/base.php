<?php
require_once(ldb_ext_root() . "/bin/mapreduce/api/core.php");

call_user_func(function() {
    ldb_load_extension("cus_demo@cus_insight");

    $constructor = function($conf, $ctx) {
        $args = json_decode($conf, true);
        $name = array_shift($args);
        if (count($args) > 1) {
            $conf = json_encode($args);
        } else {
            $conf = array_shift($args);
        }
        return cus_demo_ext_extractor_create($name, $conf, $ctx);
    };

    ldb_register(__FILE__, $constructor);
});
?>
