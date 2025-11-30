import React, { useMemo, useState } from "react";
import { Layout } from "@/components/Layout";
import { useAppStore } from "@/store/useAppStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
// checkbox removed in favor of confirm button
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  parseISO,
} from "date-fns";
import { Flame, Calendar as CalendarIcon } from "lucide-react";
import { Check } from "lucide-react"; // Added Check icon import

const Today: React.FC = () => {
  const tasks = useAppStore((s) => s.tasks);
  const toggleTask = useAppStore((s) => s.toggleTask);
  const autoCompleted = useAppStore((s) => s.autoCompleted);

  const today = new Date();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const toggleExpanded = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const todayKey = format(today, "yyyy-MM-dd");

  const todaysTasks = useMemo(
    () =>
      tasks.filter((t) => format(parseISO(t.date), "yyyy-MM-dd") === todayKey),
    [tasks, todayKey]
  );

  const todaysAuto = useMemo(
    () =>
      autoCompleted.filter(
        (a) => format(parseISO(a.date), "yyyy-MM-dd") === todayKey
      ),
    [autoCompleted, todayKey]
  );

  const completedCount = todaysTasks.filter((t) => t.isCompleted).length;
  const progressValue =
    todaysTasks.length > 0 ? (completedCount / todaysTasks.length) * 100 : 0;

  const currentStreak = useMemo(() => {
    const completedTaskDates = Array.from(
      new Set(
        tasks
          .filter((t) => t.isCompleted)
          .map((t) => parseISO(t.date))
          .map((d) =>
            new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString()
          )
      )
    )
      .map((d) => parseISO(d))
      .sort((a, b) => b.getTime() - a.getTime());

    let streak = 0;
    let last: Date | null = null;
    for (const d of completedTaskDates) {
      if (!last) {
        last = d;
        streak = 1;
      } else {
        const diff = Math.round(
          (last.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diff === 1) {
          streak++;
          last = d;
        } else if (diff > 1) {
          break;
        }
      }
    }
    return streak;
  }, [tasks]);

  // Calendar generation for current month
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);

  const monthGridStart = startOfWeek(monthStart);
  const monthGridEnd = endOfWeek(monthEnd);

  const allCalendarDays = eachDayOfInterval({
    start: monthGridStart,
    end: monthGridEnd,
  });

  const getDayStatus = (date: Date) => {
    const dayTasks = tasks.filter((t) => isSameDay(parseISO(t.date), date));
    const total = dayTasks.length;
    const completed = dayTasks.filter((t) => t.isCompleted).length;
    if (total === 0) return { status: "none", total, completed } as const;
    if (completed === 0)
      return { status: "none-completed", total, completed } as const;
    if (completed === total)
      return { status: "all", total, completed } as const;
    return { status: "partial", total, completed } as const;
  };

  const selectedDayTasks = selectedDate
    ? tasks.filter((t) => isSameDay(parseISO(t.date), selectedDate))
    : [];

  const selectedDayAuto = selectedDate
    ? autoCompleted.filter((a) => isSameDay(parseISO(a.date), selectedDate))
    : [];

  return (
    <Layout>
      <div className="p-8 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Today — {format(today, "MMMM d")}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Good {new Date().getHours() < 12 ? "morning" : "day"}!
            </p>
            <div className="flex items-center gap-4 mt-3">
              <div className="text-sm text-muted-foreground">
                {completedCount}/{todaysTasks.length} tasks completed
              </div>
              <div className="w-48">
                <Progress value={progressValue} />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Flame className="w-5 h-5 text-secondary" />
              <div>
                <div className="text-xs">Streak</div>
                <div className="font-medium">{currentStreak} days</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-foreground">Today's Tasks</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {todaysTasks.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No tasks for today.
                  </p>
                ) : (
                  todaysTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-start gap-3 p-3 rounded-lg bg-muted/40 hover:bg-muted transition-smooth"
                    >
                      <div className="pt-1">
                        {task.isCompleted ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled
                            className="opacity-80 flex items-center gap-2"
                          >
                            <Check className="w-4 h-4 text-accent" />
                            Completed
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleTask(task.id)}
                            className="flex items-center gap-2"
                          >
                            <Check className="w-4 h-4" />
                            Confirm
                          </Button>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <div>
                            <div
                              className={`font-medium ${
                                task.isCompleted
                                  ? "line-through text-muted-foreground"
                                  : "text-foreground"
                              }`}
                            >
                              {task.name}
                            </div>
                            <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                              <span
                                className={`inline-block w-2 h-2 rounded-full ${
                                  task.category === "fitness"
                                    ? "bg-chart-1"
                                    : task.category === "coding"
                                    ? "bg-chart-2"
                                    : "bg-chart-3"
                                }`}
                              ></span>
                              <span className="capitalize">
                                {task.category}
                              </span>
                            </div>
                          </div>
                          {task.description && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleExpanded(task.id)}
                            >
                              {expanded[task.id] ? "Hide" : "Details"}
                            </Button>
                          )}
                        </div>
                        {expanded[task.id] && task.description && (
                          <p className="text-sm text-muted-foreground mt-2">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="shadow-card mt-4">
              <CardHeader>
                <CardTitle className="text-foreground">
                  Completed Today
                </CardTitle>
              </CardHeader>
              <CardContent>
                {[...todaysTasks.filter((t) => t.isCompleted), ...todaysAuto]
                  .length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No completed tasks yet.
                  </p>
                ) : (
                  (
                    [
                      ...todaysTasks.filter((t) => t.isCompleted),
                      ...todaysAuto,
                    ] as any[]
                  ).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-2 rounded-md bg-accent/5 border border-accent/10 mb-2"
                    >
                      <div className="text-2xl">
                        {(item as any).icon || "✅"}
                      </div>
                      <div>
                        <div className="font-medium text-foreground">
                          {(item as any).name ||
                            (item as any).task ||
                            "Completed"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {(item as any).category || (item as any).source || ""}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-foreground">Mini Calendar</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="w-full">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CalendarIcon className="w-4 h-4" />{" "}
                      {format(today, "MMMM yyyy")}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Tap a day to view
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-2 text-center">
                    {["S", "M", "T", "W", "T", "F", "S"].map((d) => (
                      <div key={d} className="text-xs text-muted-foreground">
                        {d}
                      </div>
                    ))}

                    {allCalendarDays.map((date) => {
                      const inMonth = date.getMonth() === today.getMonth();
                      const { status } = getDayStatus(date);
                      const statusClass =
                        status === "all"
                          ? "bg-chart-1/25 border-chart-1/40"
                          : status === "partial"
                          ? "bg-chart-4/20 border-chart-4/30"
                          : status === "none-completed"
                          ? "bg-destructive/10 border-destructive/20"
                          : "";

                      return (
                        <button
                          key={date.toISOString()}
                          className={`p-2 rounded-md border ${statusClass} ${
                            inMonth ? "" : "opacity-40"
                          } text-sm`}
                          onClick={() => setSelectedDate(date)}
                        >
                          <div
                            className={`w-6 h-6 flex items-center justify-center mx-auto ${
                              isSameDay(date, today) ? "font-bold" : ""
                            }`}
                          >
                            {format(date, "d")}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-foreground">Selected Day</CardTitle>
              </CardHeader>
              <CardContent>
                {selectedDate ? (
                  <div>
                    <div className="text-sm text-muted-foreground mb-3">
                      {format(selectedDate, "EEEE, MMM d, yyyy")}
                    </div>
                    {selectedDayTasks.length === 0 &&
                    selectedDayAuto.length === 0 ? (
                      <p className="text-muted-foreground text-sm">
                        No tasks for this day.
                      </p>
                    ) : (
                      <>
                        {selectedDayTasks.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center gap-3 p-2 rounded-md bg-muted/30 mb-2"
                          >
                            <div className="text-2xl">{t.icon || "📌"}</div>
                            <div className="flex-1">
                              <div
                                className={`font-medium ${
                                  t.isCompleted
                                    ? "line-through text-muted-foreground"
                                    : "text-foreground"
                                }`}
                              >
                                {t.name}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {t.category} • {t.description || ""}
                              </div>
                            </div>
                            <div
                              className={`text-sm ${
                                t.isCompleted
                                  ? "text-accent"
                                  : "text-destructive"
                              }`}
                            >
                              {t.isCompleted ? "Completed" : "Incomplete"}
                            </div>
                          </div>
                        ))}

                        {selectedDayAuto.map((a) => (
                          <div
                            key={a.id}
                            className="flex items-center gap-3 p-2 rounded-md bg-muted/30 mb-2"
                          >
                            <div className="text-2xl">{a.icon || "✅"}</div>
                            <div className="flex-1">
                              <div className={`font-medium text-foreground`}>
                                {a.name}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {a.source || "fitness"}
                              </div>
                            </div>
                            <div className={`text-sm text-accent`}>
                              Completed
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                    <div className="mt-3">
                      <Button
                        variant="outline"
                        onClick={() => setSelectedDate(null)}
                        className="w-full"
                      >
                        Close
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Select a day on the calendar to view tasks.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Today;
