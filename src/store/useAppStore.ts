import { create } from "zustand";
import {
  AppState,
  Achievement,
  Task,
  FitnessEntry,
  CodingEntry,
  VisionCard,
  Habit,
} from "@/types";
import { saveToStorage, loadFromStorage } from "@/utils/storage";
import {
  startOfWeek,
  endOfWeek,
  isWithinInterval,
  parseISO,
  differenceInDays,
  eachDayOfInterval,
} from "date-fns";

const STORAGE_KEY = "fitcode-tracker-data";

const initialAchievements: Achievement[] = [
  {
    id: "first-workout",
    name: "First Steps",
    description: "Log your first workout",
    conditionType: "fitness-milestone",
    target: 1,
    unlocked: false,
    icon: "🏃",
  },
  {
    id: "streak-3",
    name: "Getting Started",
    description: "Complete tasks for 3 days in a row",
    conditionType: "streak",
    target: 3,
    unlocked: false,
    icon: "🔥",
  },
  {
    id: "streak-7",
    name: "Week Warrior",
    description: "Maintain a 7-day streak",
    conditionType: "streak",
    target: 7,
    unlocked: false,
    icon: "⚡",
  },
  {
    id: "coding-10",
    name: "Code Master",
    description: "Complete 10 coding tasks",
    conditionType: "coding-milestone",
    target: 10,
    unlocked: false,
    icon: "💻",
  },
  {
    id: "weekly-goal",
    name: "Weekly Champion",
    description: "Complete all weekly tasks",
    conditionType: "weekly-goal",
    target: 1,
    unlocked: false,
    icon: "🏆",
  },
  {
    id: "fitness-20",
    name: "Fitness Enthusiast",
    description: "Log 20 fitness activities",
    conditionType: "fitness-milestone",
    target: 20,
    unlocked: false,
    icon: "💪",
  },
];

const initialTasks: Task[] = [
  {
    id: "task-1",
    name: "Morning workout",
    category: "fitness",
    icon: "🏋️",
    isCompleted: false,
    date: new Date().toISOString(),
  },
  {
    id: "task-2",
    name: "Code for 2 hours",
    category: "coding",
    icon: "💻",
    isCompleted: false,
    date: new Date().toISOString(),
  },
  {
    id: "task-3",
    name: "Read tech article",
    category: "personal",
    icon: "📚",
    isCompleted: false,
    date: new Date().toISOString(),
  },
];

const initialHabits: Habit[] = [];

const loadInitialState = () => {
  const stored = loadFromStorage(STORAGE_KEY, null);
  if (stored) {
    return {
      tasks: stored.tasks ?? initialTasks,
      fitnessEntries: stored.fitnessEntries ?? [],
      autoCompleted: stored.autoCompleted ?? [],
      codingEntries: stored.codingEntries ?? [],
      achievements: stored.achievements ?? initialAchievements,
      visionCards: stored.visionCards ?? [],
      hasCompletedOnboarding: stored.hasCompletedOnboarding ?? false,
      habits: stored.habits ?? initialHabits,
    };
  }
  return {
    tasks: initialTasks,
    fitnessEntries: [],
    autoCompleted: [],
    codingEntries: [],
    achievements: initialAchievements,
    visionCards: [],
    hasCompletedOnboarding: false,
    habits: initialHabits,
  };
};

export const useAppStore = create<AppState>((set, get) => {
  const initialState = loadInitialState();

  const persistState = () => {
    const state = get();
    saveToStorage(STORAGE_KEY, {
      tasks: state.tasks,
      fitnessEntries: state.fitnessEntries,
      autoCompleted: state.autoCompleted,
      codingEntries: state.codingEntries,
      achievements: state.achievements,
      visionCards: state.visionCards,
      hasCompletedOnboarding: state.hasCompletedOnboarding,
      habits: state.habits,
    });
  };

  return {
    ...initialState,

    // Tasks
    addTask: (task) => {
      set((state) => ({
        tasks: [...state.tasks, { ...task, id: `task-${Date.now()}` }],
      }));
      persistState();
      get().checkAchievements();
    },

    toggleTask: (id) => {
      set((state) => ({
        tasks: state.tasks.map((task) =>
          task.id === id ? { ...task, isCompleted: !task.isCompleted } : task
        ),
      }));
      persistState();
      get().checkAchievements();
    },

    deleteTask: (id) => {
      set((state) => ({
        tasks: state.tasks.filter((task) => task.id !== id),
      }));
      persistState();
    },

    // Habits
    addHabit: (habit) => {
      const habitId = `habit-${Date.now()}`;
      const newHabit: Habit = {
        ...habit,
        id: habitId,
        createdAt: new Date().toISOString(),
      };

      // generate one task per day in range
      try {
        const from = parseISO(habit.from);
        const to = parseISO(habit.to);
        const days = eachDayOfInterval({ start: from, end: to });
        const generatedTasks: Task[] = days.map((d) => ({
          id: `task-${Date.now()}-${d.getTime()}`,
          name: habit.name,
          category: habit.category,
          description: habit.description,
          habitId,
          isCompleted: false,
          date: d.toISOString(),
        }));

        set((state) => ({
          habits: [...state.habits, newHabit],
          tasks: [...state.tasks, ...generatedTasks],
        }));
      } catch (e) {
        // fallback: still add habit but no generated tasks
        set((state) => ({ habits: [...state.habits, newHabit] }));
      }

      persistState();
      get().checkAchievements();
    },

    deleteHabit: (id, removeTasks = true) => {
      set((state) => ({
        habits: state.habits.filter((h) => h.id !== id),
        tasks: removeTasks
          ? state.tasks.filter((t) => t.habitId !== id)
          : state.tasks,
      }));
      persistState();
    },

    // Fitness
    addFitnessEntry: (entry) => {
      const newEntry = { ...entry, id: `fitness-${Date.now()}` };
      set((state) => ({
        fitnessEntries: [...state.fitnessEntries, newEntry],
      }));

      // create corresponding auto-completed item for Today/history
      const typeLabelMap: Record<string, string> = {
        cardio: "cardio",
        weight_workout: "weight workout",
        home_workout: "home workout",
      };

      const typeLabel =
        typeLabelMap[(entry as any).type] || (entry as any).type;
      const name = entry.duration
        ? `Completed: ${entry.duration} min ${typeLabel}`
        : `Completed: ${typeLabel} – no duration specified`;

      const autoItem = {
        date: entry.date,
        name,
        icon: "🏃",
        source: "fitness",
      };

      get().addAutoCompletedItem(autoItem);

      persistState();
      get().checkAchievements();
    },

    addAutoCompletedItem: (item) => {
      const newItem = { ...item, id: `auto-${Date.now()}` };
      set((state) => ({ autoCompleted: [...state.autoCompleted, newItem] }));
      persistState();
    },

    deleteFitnessEntry: (id) => {
      set((state) => ({
        fitnessEntries: state.fitnessEntries.filter((entry) => entry.id !== id),
      }));
      persistState();
    },

    // Coding
    addCodingEntry: (entry) => {
      set((state) => ({
        codingEntries: [
          ...state.codingEntries,
          { ...entry, id: `coding-${Date.now()}` },
        ],
      }));
      persistState();
      get().checkAchievements();
    },

    toggleCodingEntry: (id) => {
      set((state) => ({
        codingEntries: state.codingEntries.map((entry) =>
          entry.id === id ? { ...entry, completed: !entry.completed } : entry
        ),
      }));
      persistState();
      get().checkAchievements();
    },

    deleteCodingEntry: (id) => {
      set((state) => ({
        codingEntries: state.codingEntries.filter((entry) => entry.id !== id),
      }));
      persistState();
    },

    // Achievements
    unlockAchievement: (id) => {
      set((state) => ({
        achievements: state.achievements.map((achievement) =>
          achievement.id === id && !achievement.unlocked
            ? {
                ...achievement,
                unlocked: true,
                dateUnlocked: new Date().toISOString(),
              }
            : achievement
        ),
      }));
      persistState();
    },

    checkAchievements: () => {
      const state = get();

      // Check first workout
      if (state.fitnessEntries.length >= 1) {
        state.unlockAchievement("first-workout");
      }

      // Check fitness milestone
      if (state.fitnessEntries.length >= 20) {
        state.unlockAchievement("fitness-20");
      }

      // Check coding tasks
      const completedCodingTasks = state.codingEntries.filter(
        (e) => e.completed
      ).length;
      if (completedCodingTasks >= 10) {
        state.unlockAchievement("coding-10");
      }

      // Check streak based on days with completed tasks (consecutive days)
      const completedTaskDates = Array.from(
        new Set(
          state.tasks
            .filter((t) => t.isCompleted)
            .map((t) => parseISO(t.date))
            .map((d) =>
              new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString()
            )
        )
      )
        .map((d) => parseISO(d))
        .sort((a, b) => b.getTime() - a.getTime());

      let currentStreak = 0;
      let lastDate: Date | null = null;

      for (const date of completedTaskDates) {
        if (!lastDate) {
          lastDate = date;
          currentStreak = 1;
        } else {
          const daysDiff = differenceInDays(lastDate, date);
          if (daysDiff === 1) {
            currentStreak++;
            lastDate = date;
          } else if (daysDiff > 1) {
            break;
          }
        }
      }

      if (currentStreak >= 3) state.unlockAchievement("streak-3");
      if (currentStreak >= 7) state.unlockAchievement("streak-7");

      // Check weekly goal
      const now = new Date();
      const weekStart = startOfWeek(now);
      const weekEnd = endOfWeek(now);

      const weeklyTasks = state.tasks.filter((task) => {
        const taskDate = parseISO(task.date);
        return isWithinInterval(taskDate, { start: weekStart, end: weekEnd });
      });

      const allWeeklyCompleted =
        weeklyTasks.length > 0 && weeklyTasks.every((t) => t.isCompleted);
      if (allWeeklyCompleted) {
        state.unlockAchievement("weekly-goal");
      }
    },

    // Vision Board
    addVisionCard: (card) => {
      set((state) => ({
        visionCards: [
          ...state.visionCards,
          {
            ...card,
            id: `vision-${Date.now()}`,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      persistState();
    },

    updateVisionCard: (id, updates) => {
      set((state) => ({
        visionCards: state.visionCards.map((card) =>
          card.id === id ? { ...card, ...updates } : card
        ),
      }));
      persistState();
    },

    deleteVisionCard: (id) => {
      set((state) => ({
        visionCards: state.visionCards.filter((card) => card.id !== id),
      }));
      persistState();
    },

    // Settings
    setOnboardingComplete: () => {
      set({ hasCompletedOnboarding: true });
      persistState();
    },

    resetAllData: () => {
      set({
        tasks: initialTasks,
        fitnessEntries: [],
        codingEntries: [],
        achievements: initialAchievements,
        visionCards: [],
        hasCompletedOnboarding: false,
      });
      persistState();
    },
  };
});
