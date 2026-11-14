import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";

// Nothing listens here: the bug happens before a connection is attempted.
export const pool = new Pool({ connectionString: "postgres://user:pass@127.0.0.1:1/db" });

attachDatabasePool(pool);
