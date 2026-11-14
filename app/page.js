import { Suspense } from "react";
import { pool } from "../lib/db";

async function Rows() {
  const client = await pool.connect().catch(() => null);
  client?.release();
  return <p>{client ? "connected" : "no database"}</p>;
}

export default function Page() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Rows />
    </Suspense>
  );
}
