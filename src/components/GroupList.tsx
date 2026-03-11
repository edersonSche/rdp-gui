import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, FolderOpen } from "lucide-react";

interface GroupListProps {
  groups: string[];
  selectedGroup: string | null;
  onSelect: (group: string) => void;
  onRename: (oldName: string, newName: string) => void;
  onDelete: (name: string) => void;
}

export function GroupList({
  groups,
  selectedGroup,
  onSelect,
  onRename,
  onDelete,
}: GroupListProps) {
  const [renamingGroup, setRenamingGroup] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const handleStartRename = (group: string) => {
    setRenamingGroup(group);
    setRenameValue(group);
  };

  const handleRenameSubmit = () => {
    if (renamingGroup && renameValue.trim() && renameValue !== renamingGroup) {
      onRename(renamingGroup, renameValue.trim());
    }
    setRenamingGroup(null);
  };

  return (
    <div className="w-56 border-r flex flex-col h-full">
      <div className="p-3 font-semibold text-sm text-muted-foreground uppercase tracking-wider">
        Groups
      </div>
      <Separator />
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {groups.map((group) => (
            <div key={group} className="flex items-center gap-1">
              {renamingGroup === group ? (
                <Input
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onBlur={handleRenameSubmit}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRenameSubmit();
                    if (e.key === "Escape") setRenamingGroup(null);
                  }}
                  className="h-8 text-sm"
                  autoFocus
                />
              ) : (
                <>
                  <Button
                    variant={selectedGroup === group ? "secondary" : "ghost"}
                    className="flex-1 justify-start h-8 text-sm"
                    onClick={() => onSelect(group)}
                  >
                    <FolderOpen className="mr-2 h-4 w-4" />
                    {group}
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => handleStartRename(group)}
                      >
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => onDelete(group)}
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
          ))}
          {groups.length === 0 && (
            <p className="text-sm text-muted-foreground p-2">
              No groups yet. Create a connection to get started.
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
