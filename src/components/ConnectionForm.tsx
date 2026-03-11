import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Connection } from "@/services/db";

interface ConnectionFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (conn: Omit<Connection, "id"> & { id?: number }) => void;
  connection: Connection | null;
  groups: string[];
}

const defaultPort: Record<string, number> = {
  RDP: 3389,
  SSH: 22,
  Tunnel: 22,
};

export function ConnectionForm({
  open,
  onClose,
  onSave,
  connection,
  groups,
}: ConnectionFormProps) {
  const [group, setGroup] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<"RDP" | "SSH" | "Tunnel">("RDP");
  const [host, setHost] = useState("");
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [port, setPort] = useState(3389);
  const [drivePath, setDrivePath] = useState("");
  const [newGroup, setNewGroup] = useState("");
  const [useNewGroup, setUseNewGroup] = useState(false);

  useEffect(() => {
    if (connection) {
      setGroup(connection.group);
      setName(connection.name);
      setType(connection.type);
      setHost(connection.host);
      setUser(connection.user);
      setPassword(connection.password);
      setPort(connection.port);
      setDrivePath(connection.drive_path);
      setNewGroup("");
      setUseNewGroup(false);
    } else {
      setGroup(groups[0] ?? "");
      setName("");
      setType("RDP");
      setHost("");
      setUser("");
      setPassword("");
      setPort(3389);
      setDrivePath("");
      setNewGroup("");
      setUseNewGroup(groups.length === 0);
    }
  }, [connection, open, groups]);

  const handleTypeChange = (val: "RDP" | "SSH" | "Tunnel") => {
    setType(val);
    if (!connection) {
      setPort(defaultPort[val]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalGroup = useNewGroup ? newGroup.trim() : group;
    if (!finalGroup) return;
    onSave({
      ...(connection ? { id: connection.id } : {}),
      group: finalGroup,
      name,
      type,
      host,
      user,
      password,
      port,
      drive_path: drivePath,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {connection ? "Edit Connection" : "New Connection"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label>Group</Label>
            {useNewGroup ? (
              <div className="flex gap-2">
                <Input
                  value={newGroup}
                  onChange={(e) => setNewGroup(e.target.value)}
                  placeholder="New group name"
                  required
                />
                {groups.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setUseNewGroup(false)}
                  >
                    Existing
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex gap-2">
                <Select value={group} onValueChange={setGroup}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select group" />
                  </SelectTrigger>
                  <SelectContent>
                    {groups.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setUseNewGroup(true)}
                >
                  New
                </Button>
              </div>
            )}
          </div>

          <div className="grid gap-2">
            <Label>Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Connection name"
              required
            />
          </div>

          <div className="grid gap-2">
            <Label>Type</Label>
            <Select value={type} onValueChange={handleTypeChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="RDP">RDP</SelectItem>
                <SelectItem value="SSH">SSH</SelectItem>
                <SelectItem value="Tunnel">Tunnel</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>Host</Label>
            <Input
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="hostname or IP"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>User</Label>
              <Input
                value={user}
                onChange={(e) => setUser(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label>Port</Label>
              <Input
                type="number"
                value={port}
                onChange={(e) => setPort(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Password</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {type === "RDP" && (
            <div className="grid gap-2">
              <Label>Shared Folder</Label>
              <Input
                value={drivePath}
                onChange={(e) => setDrivePath(e.target.value)}
                placeholder="/path/to/shared/folder (optional)"
              />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
