import { Layout } from "@/components/Layout";
import { useAppStore } from "@/store/useAppStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { useState } from "react";
import { format, parseISO } from "date-fns";
import { TaskCategory } from "@/types";
import { Trash2, Plus } from "lucide-react";

const DailyHabits = () => {
  const habits = useAppStore((s) => s.habits);
  const addHabit = useAppStore((s) => s.addHabit);
  const deleteHabit = useAppStore((s) => s.deleteHabit);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "personal",
    from: format(new Date(), "yyyy-MM-dd"),
    to: format(new Date(), "yyyy-MM-dd"),
  });
  const [deletingHabit, setDeletingHabit] = useState<null | {
    id: string;
    name: string;
  }>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [removeGeneratedTasks, setRemoveGeneratedTasks] = useState(true);

  const handleAddClick = () => {
    // validate dates
    const from = parseISO(form.from);
    const to = parseISO(form.to);
    if (isNaN(from.getTime()) || isNaN(to.getTime())) return;
    if (from > to) return;
    setIsConfirmOpen(true);
  };

  const handleConfirmAdd = () => {
    addHabit({
      name: form.name,
      description: form.description || undefined,
      category: form.category as TaskCategory,
      from: form.from,
      to: form.to,
    });
    setIsConfirmOpen(false);
    setIsAddOpen(false);
    setForm({
      name: "",
      description: "",
      category: "personal",
      from: format(new Date(), "yyyy-MM-dd"),
      to: format(new Date(), "yyyy-MM-dd"),
    });
  };

  const handleDelete = (habitId: string, name: string) => {
    setDeletingHabit({ id: habitId, name });
    setRemoveGeneratedTasks(true);
    setIsDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    if (!deletingHabit) return;
    deleteHabit(deletingHabit.id, removeGeneratedTasks);
    setIsDeleteConfirmOpen(false);
    setDeletingHabit(null);
  };

  return (
    <Layout>
      <div className="p-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Daily Habits</h1>
            <p className="text-muted-foreground mt-1">
              Create recurring daily habits over a date range
            </p>
          </div>

          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-primary text-primary-foreground">
                <Plus className="w-4 h-4 mr-2" />
                Add New Daily Habit
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Daily Habit</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Habit Name</Label>
                  <Input
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="e.g., Morning run"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Description (optional)</Label>
                  <Textarea
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={form.category}
                      onValueChange={(v) =>
                        setForm((f) => ({ ...f, category: v }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fitness">Fitness</SelectItem>
                        <SelectItem value="coding">Coding</SelectItem>
                        <SelectItem value="personal">Personal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>From</Label>
                    <Input
                      type="date"
                      value={form.from}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, from: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div />
                  <div className="space-y-2">
                    <Label>To</Label>
                    <Input
                      type="date"
                      value={form.to}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, to: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleAddClick} className="flex-1">
                    Add Habit
                  </Button>
                  <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Habits List */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-foreground">Defined Habits</CardTitle>
          </CardHeader>
          <CardContent>
            {habits.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No habits yet. Add one using the button above.
              </p>
            ) : (
              <div className="space-y-3">
                {habits.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between p-3 rounded-md bg-muted/50"
                  >
                    <div>
                      <div className="font-medium text-foreground">
                        {h.name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {h.description && (
                          <span className="block">{h.description}</span>
                        )}
                        <span className="block">
                          {h.category} •{" "}
                          {format(parseISO(h.from), "MMM d, yyyy")} →{" "}
                          {format(parseISO(h.to), "MMM d, yyyy")}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(h.id, h.name)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Confirm Add Alert */}
        <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Add Habit</AlertDialogTitle>
              <p className="text-sm text-muted-foreground">
                Do you confirm adding a new daily habit from{" "}
                {format(parseISO(form.from), "MMM d, yyyy")} to{" "}
                {format(parseISO(form.to), "MMM d, yyyy")}?
              </p>
            </AlertDialogHeader>
            <div className="flex gap-2 mt-4">
              <AlertDialogAction onClick={handleConfirmAdd}>
                Yes, add habit
              </AlertDialogAction>
              <AlertDialogCancel onClick={() => setIsConfirmOpen(false)}>
                Cancel
              </AlertDialogCancel>
            </div>
          </AlertDialogContent>
        </AlertDialog>

        {/* Confirm Delete Alert */}
        <AlertDialog
          open={isDeleteConfirmOpen}
          onOpenChange={setIsDeleteConfirmOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Habit</AlertDialogTitle>
              <p className="text-sm text-muted-foreground">
                Do you want to remove the habit
                {deletingHabit ? ` '${deletingHabit.name}'` : ""}?
              </p>
            </AlertDialogHeader>
            <div className="mt-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={removeGeneratedTasks}
                  onChange={(e) => setRemoveGeneratedTasks(e.target.checked)}
                />
                <span className="text-sm text-muted-foreground">
                  Also remove generated tasks
                </span>
              </label>
            </div>
            <div className="flex gap-2 mt-4">
              <AlertDialogAction onClick={confirmDelete}>
                Delete
              </AlertDialogAction>
              <AlertDialogCancel onClick={() => setIsDeleteConfirmOpen(false)}>
                Cancel
              </AlertDialogCancel>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Layout>
  );
};

export default DailyHabits;
