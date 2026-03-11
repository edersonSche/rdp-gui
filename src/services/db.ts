import Database from "@tauri-apps/plugin-sql";

export interface Connection {
  id: number;
  group: string;
  name: string;
  type: "RDP" | "SSH" | "Tunnel";
  host: string;
  user: string;
  password: string;
  port: number;
  drive_path: string;
}

export type GroupedConnections = Record<string, Connection[]>;

let db: Database | null = null;

async function getDb(): Promise<Database> {
  if (!db) {
    db = await Database.load("sqlite:connections.db");
  }
  return db;
}

// Connection operations

export async function getAllConnections(): Promise<Connection[]> {
  const d = await getDb();
  return d.select<Connection[]>(
    'SELECT * FROM connection ORDER BY "group", name'
  );
}

export async function getGroupedConnections(): Promise<GroupedConnections> {
  const connections = await getAllConnections();
  const grouped: GroupedConnections = {};
  for (const conn of connections) {
    if (!grouped[conn.group]) {
      grouped[conn.group] = [];
    }
    grouped[conn.group].push(conn);
  }
  return grouped;
}

export async function getConnection(id: number): Promise<Connection | null> {
  const d = await getDb();
  const rows = await d.select<Connection[]>(
    "SELECT * FROM connection WHERE id = $1",
    [id]
  );
  return rows[0] ?? null;
}

export async function createConnection(
  conn: Omit<Connection, "id">
): Promise<void> {
  const d = await getDb();
  await d.execute(
    'INSERT INTO connection ("group", name, type, host, user, password, port, drive_path) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    [conn.group, conn.name, conn.type, conn.host, conn.user, conn.password, conn.port, conn.drive_path]
  );
}

export async function updateConnection(conn: Connection): Promise<void> {
  const d = await getDb();
  await d.execute(
    'UPDATE connection SET "group"=$1, name=$2, type=$3, host=$4, user=$5, password=$6, port=$7, drive_path=$8 WHERE id=$9',
    [conn.group, conn.name, conn.type, conn.host, conn.user, conn.password, conn.port, conn.drive_path, conn.id]
  );
}

export async function deleteConnection(id: number): Promise<void> {
  const d = await getDb();
  await d.execute("DELETE FROM connection WHERE id = $1", [id]);
}

// Group operations

export async function getGroups(): Promise<string[]> {
  const d = await getDb();
  const rows = await d.select<{ group: string }[]>(
    'SELECT DISTINCT "group" FROM connection ORDER BY "group"'
  );
  return rows.map((r) => r.group);
}

export async function renameGroup(
  oldName: string,
  newName: string
): Promise<void> {
  const d = await getDb();
  await d.execute('UPDATE connection SET "group" = $1 WHERE "group" = $2', [
    newName,
    oldName,
  ]);
}

export async function deleteGroup(name: string): Promise<void> {
  const d = await getDb();
  await d.execute('DELETE FROM connection WHERE "group" = $1', [name]);
}
