import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Pencil, Trash2, Play, ClipboardCopy, Copy, Monitor, Terminal, ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import type { Connection } from "@/services/db";

interface ConnectionListProps {
  connections: Connection[];
  onEdit: (conn: Connection) => void;
  onDelete: (id: number) => void;
  onConnect: (conn: Connection) => void;
  onDuplicate: (conn: Connection) => void;
}

const typeConfig: Record<string, { icon: typeof Monitor; className: string }> = {
  RDP: {
    icon: Monitor,
    className: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800",
  },
  SSH: {
    icon: Terminal,
    className: "bg-green-100 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800",
  },
  Tunnel: {
    icon: ArrowLeftRight,
    className: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800",
  },
};

export function ConnectionList({
  connections,
  onEdit,
  onDelete,
  onConnect,
  onDuplicate,
}: ConnectionListProps) {
  if (connections.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No connections in this group.
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Host</TableHead>
          <TableHead>User</TableHead>
          <TableHead>Port</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {connections.map((conn) => (
          <TableRow key={conn.id}>
            <TableCell className="font-medium">{conn.name}</TableCell>
            <TableCell>
              {(() => {
                const config = typeConfig[conn.type];
                const Icon = config?.icon ?? Monitor;
                return (
                  <Badge variant="outline" className={config?.className}>
                    <Icon className="h-3 w-3 mr-1" />
                    {conn.type}
                  </Badge>
                );
              })()}
            </TableCell>
            <TableCell>{conn.host}</TableCell>
            <TableCell>{conn.user}</TableCell>
            <TableCell>{conn.port}</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => onConnect(conn)}
                  title="Connect"
                >
                  <Play className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    navigator.clipboard.writeText(conn.password).then(() => {
                      toast.success("Password copied to clipboard");
                    });
                  }}
                  title="Copy password"
                >
                  <ClipboardCopy className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => onDuplicate(conn)}
                  title="Duplicate"
                >
                  <Copy className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => onEdit(conn)}
                  title="Edit"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive"
                  onClick={() => onDelete(conn.id)}
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
