import { useEffect, useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/useTheme";
import { Toaster } from "@/components/ui/sonner";
import { GroupList } from "@/components/GroupList";
import { ConnectionList } from "@/components/ConnectionList";
import { ConnectionForm } from "@/components/ConnectionForm";
import {
  type Connection,
  type GroupedConnections,
  getGroupedConnections,
  getGroups,
  createConnection,
  updateConnection,
  deleteConnection,
  renameGroup,
  deleteGroup,
} from "@/services/db";
import { Plus, Sun, Moon, Monitor } from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

function App() {
  const { mode, setTheme } = useTheme();
  const [grouped, setGrouped] = useState<GroupedConnections>({});
  const [groups, setGroups] = useState<string[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingConn, setEditingConn] = useState<Connection | null>(null);

  const reload = useCallback(async () => {
    const g = await getGroupedConnections();
    const gr = await getGroups();
    setGrouped(g);
    setGroups(gr);
    invoke("refresh_tray").catch(() => {});
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (selectedGroup === null && groups.length > 0) {
      setSelectedGroup(groups[0]);
    }
    if (selectedGroup && !groups.includes(selectedGroup)) {
      setSelectedGroup(groups[0] ?? null);
    }
  }, [groups, selectedGroup]);

  const handleSave = async (
    conn: Omit<Connection, "id"> & { id?: number }
  ) => {
    if (conn.id) {
      await updateConnection(conn as Connection);
    } else {
      await createConnection(conn);
    }
    setFormOpen(false);
    setEditingConn(null);
    await reload();
    setSelectedGroup(conn.group);
  };

  const handleDelete = async (id: number) => {
    await deleteConnection(id);
    await reload();
  };

  const handleConnect = async (conn: Connection) => {
    try {
      await invoke("execute_connection", {
        params: {
          type: conn.type,
          group: conn.group,
          name: conn.name,
          host: conn.host,
          user: conn.user,
          password: conn.password,
          port: conn.port,
          drive_path: conn.drive_path,
        },
      });
    } catch (e) {
      console.error("Connection failed:", e);
    }
  };

  const handleRenameGroup = async (oldName: string, newName: string) => {
    await renameGroup(oldName, newName);
    await reload();
    setSelectedGroup(newName);
  };

  const handleDeleteGroup = async (name: string) => {
    await deleteGroup(name);
    await reload();
  };

  const handleDuplicate = async (conn: Connection) => {
    await createConnection({
      group: conn.group,
      name: `${conn.name} (copy)`,
      type: conn.type,
      host: conn.host,
      user: conn.user,
      password: conn.password,
      port: conn.port,
      drive_path: conn.drive_path,
    });
    await reload();
  };

  const handleEdit = (conn: Connection) => {
    setEditingConn(conn);
    setFormOpen(true);
  };

  const handleNew = () => {
    setEditingConn(null);
    setFormOpen(true);
  };

  const currentConnections = selectedGroup ? grouped[selectedGroup] ?? [] : [];

  return (
    <div className="flex h-screen">
      <GroupList
        groups={groups}
        selectedGroup={selectedGroup}
        onSelect={setSelectedGroup}
        onRename={handleRenameGroup}
        onDelete={handleDeleteGroup}
      />

      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h1 className="text-lg font-semibold">
            {selectedGroup ?? "Connections"}
          </h1>
          <div className="flex items-center gap-2">
            <Select value={mode} onValueChange={(v) => setTheme(v as "light" | "dark" | "system")}>
              <SelectTrigger className="w-[130px] h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">
                  <Sun className="mr-2 h-4 w-4 inline" /> Light
                </SelectItem>
                <SelectItem value="dark">
                  <Moon className="mr-2 h-4 w-4 inline" /> Dark
                </SelectItem>
                <SelectItem value="system">
                  <Monitor className="mr-2 h-4 w-4 inline" /> System
                </SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={handleNew}>
              <Plus className="mr-2 h-4 w-4" />
              New Connection
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4">
          <ConnectionList
            connections={currentConnections}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onConnect={handleConnect}
            onDuplicate={handleDuplicate}
          />
        </div>
      </div>

      <ConnectionForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingConn(null);
        }}
        onSave={handleSave}
        connection={editingConn}
        groups={groups}
      />

      <Toaster />
    </div>
  );
}

export default App;
