#!/bin/sh
# Apply the v0.4.5 install-schema-extensions sequence after platform AutoMigrate.
set -eu
cd /bootstrap/sql

query() {
    mysql --host=mysql --user=loopforge --batch --skip-column-names loopforge "$@"
}

for pair in run_telemetry:adapter run_logs:level; do
    table=${pair%:*}
    column=${pair#*:}
    count=$(query -e "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='$table' AND column_name='$column'")
    case "$count" in
        0) sed -n "/^ALTER TABLE $table\$/,/;\$/p" 001_run_obs_generated_columns.sql | query ;;
        1) ;;
        *) echo "Unexpected column count for $table.$column" >&2; exit 1 ;;
    esac
done

for file in seed/*.sql 033_generic_sop_mr_node.sql 038_generic_sop_host_credentials.sql 043_loop_terminology.sql; do
    query < "$file"
done
