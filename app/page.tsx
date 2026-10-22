"use client";
import { DateField, TimeField } from "@/components/form-pickers";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  ArrowRightLeft,
  Menu,
  X,
  CalendarDays,
  Users,
  ReceiptText,
  Plus,
  ArrowUpRight,
  Clock3,
  Link2,
  BookOpen,
  Download,
  Trash2,
  RotateCcw,
  Wallet,
  CalendarCheck,
  ExternalLink,
  Copy,
  Pencil,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton as BaseSidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Toaster, toast } from "sonner";
import TelegramSettings from "@/components/telegram-settings";
import TeacherProfileForm from "@/components/teacher-profile";
import InvoiceWorkspace, {
  InvoiceDocument,
} from "@/components/invoice-workspace";
import LessonPackages from "@/components/lesson-packages";
import BookingSlots from "@/components/booking-slots";
import StudentPortal from "@/components/student-portal";
import StudentProfile from "@/components/student-profile";
import StudentDirectory from "@/components/student-directory";
import ScheduleView from "@/components/schedule-view";
import LessonCompletion from "@/components/lesson-completion";
import Groups from "@/components/groups";
import StatisticsDashboard from "@/components/statistics-dashboard";
import DurationInput from "@/components/duration-input";
import WeeklyLessonPicker from "@/components/weekly-lesson-picker";
import WeeklyScheduleManager from "@/components/weekly-schedule-manager";
import FamilyAccess from "@/components/family-access";
import ViewTransition from "@/components/view-transition";
import { Checkbox } from "@/components/ui/checkbox";
import Payments, { BalanceSummary } from "@/components/payments";
import {
  Data,
  Student,
  Lesson,
  money,
  amount,
  dayKey,
  endTime,
  demoData,
  moscowNow,
  nextLessonSlot,
  repeatLessons,
  normalizePayments,
  statement,
  extendWeeklySchedule,
  stopWeeklySchedule,
  removeLegacySeries,
  attends,
  studentAmount,
  lessonTotal,
  attendanceLabel,
  packageUsage,
  validBirthDate,
  reservePaidPackage,
  editSeriesFuture,
  removeLessonsInRange,
  removeLesson,
  rescheduleLesson,
  findLessonConflicts,
  LessonConflict,
} from "@/lib/model";
function SidebarMenuButton({
  onClick,
  ...props
}: React.ComponentProps<typeof BaseSidebarMenuButton>) {
  const { setOpenMobile } = useSidebar();
  return (
    <BaseSidebarMenuButton
      {...props}
      onClick={(e) => {
        onClick?.(e);
        setOpenMobile(false);
      }}
    />
  );
}
function ProfileMenuButton({
  onClick,
  ...props
}: React.ComponentProps<"button">) {
  const { setOpenMobile } = useSidebar();
  return (
    <button
      {...props}
      onClick={(e) => {
        onClick?.(e);
        setOpenMobile(false);
      }}
    />
  );
}
function MobileMenuButton({ close = false }: { close?: boolean }) {
  const { openMobile, setOpenMobile } = useSidebar();
  return (
    <button
      type="button"
      className="mobile-menu-button"
      aria-label={close ? "Закрыть меню" : "Открыть меню"}
      aria-expanded={openMobile}
      onClick={() => setOpenMobile(!close)}
    >
      {close ? <X size={23} /> : <Menu size={23} />}
    </button>
  );
}
function SidebarCollapseButton() {
  const { state, toggleSidebar } = useSidebar();
  const collapsed = state === "collapsed";
  return (
    <button
      type="button"
      className="sidebar-inline-trigger"
      aria-label={collapsed ? "Развернуть меню" : "Свернуть меню"}
      title={collapsed ? "Развернуть меню" : "Свернуть меню"}
      onClick={toggleSidebar}
    >
      {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
    </button>
  );
}
function CloseMobileOnView({ view }: { view: string }) {
  const { setOpenMobile } = useSidebar();
  useEffect(() => setOpenMobile(false), [view, setOpenMobile]);
  return null;
}
const empty: Data = { students: [], lessons: [], demo: false };
const initials = (s: string) =>
  s
    .split(" ")
    .slice(0, 2)
    .map((x) => x[0])
    .join("");
const shortDate = (s: string) =>
  new Date(s + "T12:00:00").toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
  });
const shiftDate = (s: string, n: number) => {
  const d = new Date(s + "T12:00:00");
  d.setDate(d.getDate() + n);
  return dayKey(d);
};
function Picker({
  value,
  onChange,
  items,
  disabled = false,
  placeholder,
}: {
  value: string;
  onChange: (s: string) => void;
  items: { id: string; name: string }[];
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <Select
      value={value}
      onValueChange={(v) => {
        if (v) onChange(v);
      }}
      disabled={disabled}
    >
      <SelectTrigger className="pick">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {items.map((i) => (
          <SelectItem value={i.id} key={i.id}>
            {i.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
function avatarUrl(key: string) {
  return "/api/student-avatar?key=" + encodeURIComponent(key);
}
function Avatar({ s }: { s: Student }) {
  return (
    <span className={"avatar c" + s.color}>
      {s.avatar ? <img src={avatarUrl(s.avatar)} alt="" /> : initials(s.name)}
    </span>
  );
}
export default function Home() {
  const profileReturnRef = useRef("students");
  const [lessonTab, setLessonTab] = useState<"main" | "details">("main");
  const [sidebarOpen, setSidebarOpen] = useState(true),
    [data, setData] = useState<Data>(empty),
    [revision, setRevision] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    [view, setView] = useState("calendar"),
    [profileStudentId, setProfileStudentId] = useState(""),
    [anchor, setAnchor] = useState(moscowNow()),
    [filter, setFilter] = useState("all"),
    [mode, setMode] = useState("day"),
    [modal, setModal] = useState(""),
    [student, setStudent] = useState<Student | null>(null),
    [studentDraft, setStudentDraft] = useState<Student | null>(null),
    [editingStudent, setEditingStudent] = useState(false),
    [avatarDraft, setAvatarDraft] = useState<string | null>(null),
    [avatarPreview, setAvatarPreview] = useState(""),
    [lesson, setLesson] = useState<Lesson | null>(null),
    [lessonConflicts, setLessonConflicts] = useState<LessonConflict[]>([]),
    [rescheduleDate, setRescheduleDate] = useState(""),
    [rescheduleStart, setRescheduleStart] = useState(""),
    [confirm, setConfirm] = useState(""),
    [month, setMonth] = useState(dayKey(moscowNow()).slice(0, 7)),
    [invoiceStudentIds, setInvoiceStudentIds] = useState<string[]>([]),
    [repeat, setRepeat] = useState<"once" | "weekly">("once"),
    [weekdayTimes, setWeekdayTimes] = useState<Record<string, string>>({}),
    [weeklyRuleId, setWeeklyRuleId] = useState(""),
    [seriesScope, setSeriesScope] = useState<"single" | "future">("single"),
    [holidayFrom, setHolidayFrom] = useState(dayKey(moscowNow())),
    [holidayTo, setHolidayTo] = useState(shiftDate(dayKey(moscowNow()), 6)),
    [guest, setGuest] = useState<any>(null),
    [isGuest, setIsGuest] = useState(false);
  useEffect(() => {
    if (modal === "lesson") setLessonTab("main");
  }, [modal]);
  useEffect(() => {
    const stored = document.cookie.match(/(?:^|; )sidebar_state=(true|false)/);
    if (stored) setSidebarOpen(stored[1] === "true");
    const params = new URLSearchParams(location.search);
    const token = params.get("student");
    const profileId = params.get("studentProfile");
    if (profileId) {
      setProfileStudentId(profileId);
      setView("student-profile");
    }
    if (token) {
      setIsGuest(true);
      fetch("/api/student?token=" + encodeURIComponent(token))
        .then(async (r) => {
          const v: any = await r.json();
          if (!r.ok) throw Error(v.error || "Ссылка недоступна");
          setGuest(v);
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
      return;
    }
    reload();
  }, []);
  useEffect(() => {
    const onPopState = () => {
      const id =
        new URLSearchParams(location.search).get("studentProfile") || "";
      setProfileStudentId(id);
      if (!id)
        setView((current) =>
          current === "student-profile" ? profileReturnRef.current : current,
        );
      else setView("student-profile");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  useEffect(() => {
    const context = (document as any).modelContext;
    if (!context?.registerTool || loading || error || isGuest) return;
    const lifecycle = new AbortController();
    Promise.resolve(
      context.registerTool(
        {
          name: "open_teacher_section",
          title: "Открыть раздел преподавателя",
          description:
            "Открывает расписание, учеников или счета; не меняет данные.",
          inputSchema: {
            type: "object",
            properties: {
              section: {
                type: "string",
                enum: ["calendar", "students", "invoices"],
              },
            },
            required: ["section"],
            additionalProperties: false,
          },
          annotations: { readOnlyHint: true },
          execute(input: any) {
            if (
              !input ||
              !["calendar", "students", "invoices"].includes(input.section)
            )
              throw Error("Неизвестный раздел");
            setView(input.section);
            return { section: input.section };
          },
        },
        { signal: lifecycle.signal },
      ),
    ).catch(() => {});
    return () => lifecycle.abort();
  }, [loading, error, isGuest]);
  async function reload() {
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/workspace");
      const v: any = await r.json();
      if (!r.ok) throw Error(v.error);
      setData(normalizePayments(v.data));
      setRevision(v.revision);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  async function save(next: Data) {
    next = normalizePayments(next);
    if (saving) return false;
    setSaving(true);
    try {
      const r = await fetch("/api/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: next, revision }),
      });
      const v: any = await r.json();
      if (!r.ok) throw Error(v.error);
      setData(v.data || next);
      setRevision(v.revision);
      return true;
    } catch (e: any) {
      toast.error(e.message);
      return false;
    } finally {
      setSaving(false);
    }
  }
  const today = dayKey(moscowNow());
  const monday = new Date(anchor);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return d;
  });
  const weekLessons = data.lessons.filter(
    (l) =>
      l.date >= dayKey(days[0]) &&
      l.date <= dayKey(days[6]) &&
      (l.status === "planned" || l.status === "done") &&
      (filter === "all" || attends(l, filter)),
  );
  const monthLessons = data.lessons.filter(
    (l) =>
      l.date.startsWith(month) &&
      (l.status === "done" || l.status === "missed_paid"),
  );
  const billed = monthLessons.reduce((a, l) => a + lessonTotal(l), 0),
    paid = data.students.reduce(
      (a, s) => a + statement(data, s.id, month).received,
      0,
    );
  const rescheduleBasis =
    data.lessons.find((item) => item.id === lesson?.rescheduledToId) || lesson;
  const reschedulePackageInvalid =
    !!rescheduleDate &&
    Object.values(rescheduleBasis?.packageRefs || {}).some((id) => {
      const pack = data.packages?.find((pack) => pack.id === id);
      return (
        !pack ||
        rescheduleDate < pack.starts ||
        rescheduleDate > pack.expires ||
        pack.minutes !== rescheduleBasis?.minutes
      );
    });
  const profileStudent =
    data.students.find((s) => s.id === profileStudentId) || null;
  const previousHomework =
    lesson &&
    !lesson.groupId &&
    repeat === "once" &&
    !data.lessons.some((item) => item.id === lesson.id) &&
    lesson.studentId
      ? data.lessons
          .filter(
            (item) =>
              !item.groupId &&
              attends(item, lesson.studentId) &&
              item.homework?.trim() &&
              ["done", "planned"].includes(item.status) &&
              item.date + item.start < lesson.date + lesson.start,
          )
          .sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start))[0]
      : undefined;
  function openStudent(s?: Student) {
    const value = s || {
      id: crypto.randomUUID(),
      name: "",
      subject: data.profile?.subject || "",
      rate: data.profile?.rate ?? 1800,
      mode: data.profile?.mode || "hour",
      minutes: data.profile?.minutes ?? 60,
      color: data.students.length % 4,
      meeting: "",
      materials: "",
      token: crypto.randomUUID() + crypto.randomUUID(),
    };
    setStudent(value);
    setStudentDraft(value);
    setEditingStudent(!s);
    setAvatarDraft(null);
    setAvatarPreview(value.avatar ? avatarUrl(value.avatar) : "");
    setModal("student");
  }
  function openStudentProfile(s: Student) {
    if (view !== "student-profile") profileReturnRef.current = view;
    const url = new URL(location.href);
    url.searchParams.delete("student");
    url.searchParams.set("studentProfile", s.id);
    history.pushState({ studentProfile: s.id }, "", url);
    setProfileStudentId(s.id);
    setView("student-profile");
  }
  function closeStudentProfile() {
    const url = new URL(location.href);
    url.searchParams.delete("studentProfile");
    history.replaceState({}, "", url);
    setProfileStudentId("");
    setView(profileReturnRef.current);
  }
  function navigateSection(section: string) {
    if (profileStudentId) {
      const url = new URL(location.href);
      url.searchParams.delete("studentProfile");
      history.replaceState({}, "", url);
      setProfileStudentId("");
    }
    setView(section);
  }
  function newLessonForStudent(s: Student, date = today) {
    const minutes = s.minutes ?? data.profile?.minutes ?? 60,
      slot = nextLessonSlot(date, minutes);
    setLessonConflicts([]);
    setRescheduleDate("");
    setRescheduleStart("");
    setRepeat("once");
    setWeekdayTimes({});
    setSeriesScope("single");
    setLesson({
      id: crypto.randomUUID(),
      studentId: s.id,
      date: slot.date,
      start: slot.start,
      minutes,
      rate: s.rate,
      mode: s.mode,
      status: "planned",
      paid: false,
      note: "",
    });
    setModal("lesson");
  }
  async function prepareAvatar(file: File) {
    if (!file.type.startsWith("image/"))
      throw Error("Выберите файл изображения");
    if (file.size > 12 * 1024 * 1024)
      throw Error("Исходное фото должно быть не больше 12 МБ");
    const bitmap = await createImageBitmap(file);
    try {
      let size = 320;
      for (let attempt = 0; attempt < 4; attempt++) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext("2d");
        if (!context) throw Error("Не удалось обработать фото");
        const scale = Math.max(size / bitmap.width, size / bitmap.height),
          width = bitmap.width * scale,
          height = bitmap.height * scale;
        context.drawImage(
          bitmap,
          (size - width) / 2,
          (size - height) / 2,
          width,
          height,
        );
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(
            resolve,
            "image/jpeg",
            [0.84, 0.76, 0.66, 0.56][attempt],
          ),
        );
        if (blob && blob.size <= 180 * 1024)
          return await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              typeof reader.result === "string"
                ? resolve(reader.result)
                : reject(Error("Не удалось прочитать фото"));
            reader.onerror = () => reject(Error("Не удалось прочитать фото"));
            reader.readAsDataURL(blob);
          });
        size = Math.round(size * 0.8);
      }
      throw Error(
        "Не удалось уменьшить фото до 180 КБ. Выберите другое изображение",
      );
    } finally {
      bitmap.close();
    }
  }
  async function chooseAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget,
      file = input.files?.[0];
    if (!file) return;
    try {
      const preview = await prepareAvatar(file);
      setAvatarDraft(preview);
      setAvatarPreview(preview);
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Не удалось обработать фотографию",
      );
    } finally {
      input.value = "";
    }
  }
  async function removeStoredAvatar(key: string) {
    try {
      await fetch("/api/student-avatar", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
    } catch {}
  }
  async function submitStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!student || !editingStudent) return;
    if (student.birthDate && !validBirthDate(student.birthDate)) {
      toast.error("Проверьте дату рождения");
      return;
    }
    let updated = {
        ...student,
        minutes: student.minutes ?? data.profile?.minutes ?? 60,
      },
      uploadedKey = "";
    const previousAvatar = student.avatar;
    try {
      if (avatarDraft !== null) {
        if (!avatarDraft) delete updated.avatar;
        else {
          const response = await fetch("/api/student-avatar", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                studentId: student.id,
                image: avatarDraft,
              }),
            }),
            result: any = await response.json();
          if (!response.ok || typeof result.key !== "string")
            throw Error(result.error || "Не удалось загрузить фото");
          uploadedKey = result.key;
          updated = { ...updated, avatar: uploadedKey };
        }
      }
      const ok = await save({
        ...data,
        students: [
          ...data.students.filter((s) => s.id !== updated.id),
          updated,
        ],
      });
      if (!ok) {
        if (uploadedKey) await removeStoredAvatar(uploadedKey);
        return;
      }
      if (previousAvatar && previousAvatar !== updated.avatar)
        await removeStoredAvatar(previousAvatar);
      setStudent(updated);
      setStudentDraft(updated);
      setAvatarDraft(null);
      setAvatarPreview(updated.avatar ? avatarUrl(updated.avatar) : "");
      setModal("");
      setEditingStudent(false);
      toast.success("Ученик сохранён");
    } catch (error) {
      if (uploadedKey) await removeStoredAvatar(uploadedKey);
      toast.error(
        error instanceof Error ? error.message : "Не удалось сохранить ученика",
      );
    }
  }
  function openLesson(l?: Lesson, date?: string) {
    setLessonConflicts([]);
    const replacement = data.lessons.find(
      (item) => item.id === l?.rescheduledToId,
    );
    setRescheduleDate(replacement?.date || "");
    setRescheduleStart(replacement?.start || l?.start || "10:00");
    setRepeat("once");
    setWeekdayTimes({});
    setSeriesScope("single");
    if (!data.students.length) {
      toast("Сначала добавьте ученика");
      openStudent();
      return;
    }
    const selected = data.students.find((s) => s.id === filter);
    const s = selected || data.students[0],
      minutes = s.minutes ?? data.profile?.minutes ?? 60,
      slot = nextLessonSlot(date, minutes);
    setLesson(
      l?.groupId && l.status === "done"
        ? {
            ...l,
            attendance: Object.fromEntries(
              (l.participantIds || [l.studentId]).map((id) => [
                id,
                l.attendance?.[id] || "present",
              ]),
            ),
          }
        : l || {
            id: crypto.randomUUID(),
            studentId: selected?.id || "",
            date: slot.date,
            start: slot.start,
            minutes,
            rate: s.rate,
            mode: s.mode,
            status: "planned",
            paid: false,
            note: "",
          },
    );
    setModal(l ? "lesson-card" : "lesson");
  }
  function openHolidays() {
    const from = dayKey(moscowNow());
    setHolidayFrom(from);
    setHolidayTo(shiftDate(from, 6));
    setModal("holidays");
  }
  async function submitLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!lesson) return;
    if (!lesson.studentId) {
      toast.error("Выберите ученика или группу");
      return;
    }
    const lessonStatus = lesson.status;
    if (
      lesson.groupId &&
      lessonStatus === "done" &&
      (lesson.participantIds || [lesson.studentId]).some(
        (id) => !lesson.attendance?.[id],
      )
    ) {
      toast.error("Отметьте посещаемость каждого участника группы");
      return;
    }
    const start =
      Number(lesson.start.slice(0, 2)) * 60 + Number(lesson.start.slice(3));
    if (repeat === "once" && start + lesson.minutes > 1440) {
      toast.error("Занятие должно закончиться в тот же день");
      return;
    }
    if (lessonStatus === "rescheduled") {
      try {
        const next = rescheduleLesson(
          data,
          lesson,
          rescheduleDate,
          rescheduleStart,
        );
        if (await save(next)) {
          setModal("");
          toast.success("Занятие перенесено");
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Не удалось перенести занятие",
        );
      }
      return;
    }
    if (
      lesson.seriesId &&
      seriesScope === "future" &&
      (lessonStatus === "planned" || lessonStatus === "cancelled")
    ) {
      const patch: {
        date?: string;
        start?: string;
        minutes?: number;
        rate?: number;
        mode?: "hour" | "lesson";
        note?: string;
        homework?: string;
        status?: "cancelled";
      } = {
        date: lesson.date,
        start: lesson.start,
        minutes: lesson.minutes,
        rate: lesson.rate,
        mode: lesson.mode,
        note: lesson.note,
        homework: lesson.homework,
      };
      if (lessonStatus === "cancelled") patch.status = "cancelled";
      if (await save(editSeriesFuture(data, lesson.id, patch))) {
        setModal("");
        toast.success("Будущие занятия серии обновлены");
      }
    } else {
      let batch: Lesson[];
      let nextData: Data;
      try {
        if (
          repeat === "weekly" &&
          !data.lessons.some((l) => l.id === lesson.id)
        ) {
          if (lesson.status !== "planned")
            throw Error(
              "Для еженедельного расписания выберите статус «Запланировано»",
            );
          if (!Object.keys(weekdayTimes).length)
            throw Error("Выберите хотя бы один день недели");
          const ruleId = crypto.randomUUID();
          const rule = {
            id: ruleId,
            startDate: lesson.date,
            times: weekdayTimes,
            lesson: {
              ...lesson,
              weeklyRuleId: ruleId,
              packageRefs: undefined,
              packagePrices: undefined,
            },
          };
          nextData = extendWeeklySchedule({
            ...data,
            weeklyRules: [...(data.weeklyRules || []), rule],
          });
          batch = nextData.lessons.filter((l) => l.weeklyRuleId === ruleId);
        } else {
          batch = [lesson];
          nextData = {
            ...data,
            lessons: [
              ...data.lessons.filter((l) => l.id !== lesson.id),
              lesson,
            ],
          };
        }
      } catch (e: any) {
        toast.error(e.message);
        return;
      }
      const nextLessons = nextData.lessons;
      const conflicts = findLessonConflicts(
        data.lessons.filter((l) => l.id !== lesson.id),
        batch,
      );
      if (conflicts.length) {
        setLessonConflicts(conflicts);
        toast.error("Найдены пересечения — проверьте занятия ниже");
        return;
      }
      setLessonConflicts([]);
      if (!data.lessons.some((item) => item.id === lesson.id)) {
        const ids = new Set(batch.map((item) => item.id));
        for (const pack of data.packages || [])
          if (
            (lesson.participantIds || [lesson.studentId]).includes(
              pack.studentId,
            )
          )
            nextData = reservePaidPackage(nextData, pack.id, ids);
      }
      if (await save(nextData)) {
        if (
          lesson.groupId &&
          filter !== "all" &&
          !lesson.participantIds?.includes(filter)
        )
          setFilter("all");
        setModal("");
        toast.success(
          repeat === "weekly"
            ? "Еженедельное расписание сохранено"
            : "Занятие сохранено",
        );
      }
    }
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Скопировано");
    } catch {
      toast.error(
        "Не удалось скопировать. Выделите и скопируйте ссылку вручную.",
      );
    }
  }
  function groupAttendanceComplete(lesson: Lesson) {
    return (lesson.participantIds || [lesson.studentId]).every(
      (id) => !!lesson.attendance?.[id],
    );
  }
  function groupCostBreakdown(lesson: Lesson) {
    const participants = lesson.participantIds || [lesson.studentId];
    if (lesson.status === "done" && !groupAttendanceComplete(lesson))
      return "Отметьте всех участников для расчёта";
    return participants.some(
      (id) =>
        lesson.packagePrices?.[id] !== undefined ||
        lesson.attendance?.[id] === "absent_free",
    )
      ? `Начисление по участникам · ${participants.length} чел.`
      : `${money(amount(lesson))} × ${participants.length} участников`;
  }
  function invoiceText(s: Student) {
    const ls = monthLessons
        .filter((l) => attends(l, s.id))
        .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)),
      b = statement(data, s.id, month);
    return (
      `СЧЁТ ЗА ЗАНЯТИЯ\n${s.name}\n${month}\n\n` +
      ls
        .map(
          (l) =>
            `${shortDate(l.date)} · ${l.start}–${endTime(l)}${l.groupId ? ` · Группа «${data.groups?.find((g) => g.id === l.groupId)?.name || "Групповое занятие"}»` : ""} · ${l.status === "done" ? (l.actualMinutes ?? l.minutes) : l.minutes} мин · ${money(studentAmount(l, s.id))} · ${attendanceLabel(l, s.id)}`,
        )
        .join("\n") +
      `\n\n${b.opening < 0 ? "Аванс" : "Долг"} на начало месяца: ${money(Math.abs(b.opening))}\nНачислено: ${money(b.billed)}\nПоступило: ${money(b.received)}\nК оплате на конец месяца: ${money(b.due)}\nАванс на следующий месяц: ${money(b.credit)}`
    );
  }
  function downloadInvoice(s: Student) {
    const url = URL.createObjectURL(
      new Blob(["\ufeff" + invoiceText(s)], {
        type: "text/plain;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `Счёт-${s.name}-${month}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }
  if (isGuest)
    return loading ? (
      <div className="guest">Загружаем расписание…</div>
    ) : error ? (
      <div className="guest">{error}</div>
    ) : guest ? (
      <StudentPortal data={guest} onUpdate={setGuest} />
    ) : null;
  return (
    <SidebarProvider
      open={sidebarOpen}
      onOpenChange={setSidebarOpen}
      style={
        {
          "--sidebar-width": "264px",
          "--sidebar-width-icon": "68px",
        } as React.CSSProperties
      }
    >
      <CloseMobileOnView view={view} />
      <Toaster position="bottom-right" richColors />
      <Sidebar className="app-sidebar" collapsible="icon">
        <SidebarHeader>
          <div className="sidebar-brand-row">
            <div className="brand">
              <span className="brand-icon">
                <BookOpen size={23} />
              </span>
              <span className="brand-word">
                урок<span className="brand-dot">.</span>
              </span>
            </div>
            <SidebarCollapseButton />
            <MobileMenuButton close />
          </div>
        </SidebarHeader>
        <SidebarContent className="app-navigation">
          {[
            {
              label: "ПЛАНИРОВАНИЕ",
              items: [
                { id: "calendar", name: "Расписание", icon: CalendarDays },
                { id: "booking", name: "Свободные окна", icon: Clock3 },
                { id: "groups", name: "Групповые занятия", icon: Network },
              ],
            },
            {
              label: "УЧЕНИКИ",
              items: [{ id: "students", name: "Ученики", icon: Users }],
            },
            {
              label: "ФИНАНСЫ И АНАЛИТИКА",
              items: [
                { id: "invoices", name: "Счета и оплата", icon: ReceiptText },
                { id: "packages", name: "Абонементы", icon: Wallet },
                { id: "analytics", name: "Статистика", icon: CalendarCheck },
              ],
            },
          ].map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-caption">{group.label}</div>
              <SidebarMenu>
                {group.items.map((n) => (
                  <SidebarMenuItem key={n.id}>
                    <SidebarMenuButton
                      isActive={view === n.id}
                      tooltip={n.name}
                      aria-label={n.name}
                      aria-current={view === n.id ? "page" : undefined}
                      onClick={() => navigateSection(n.id)}
                      className="nav-button"
                    >
                      <span className="nav-icon">
                        <n.icon size={19} />
                      </span>
                      <span className="nav-label">{n.name}</span>
                      {n.id === "students" && (
                        <span className="nav-count">
                          {data.students.length}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </div>
          ))}
        </SidebarContent>
        <SidebarFooter>
          <ProfileMenuButton
            title="Настройки профиля"
            aria-label="Настройки профиля"
            className="profile profile-button"
            onClick={() => navigateSection("profile")}
          >
            <span className="avatar c0">
              {initials(data.profile?.name || "Преподаватель")}
            </span>
            <div>
              <b>{data.profile?.name || "Преподаватель"}</b>
              <small>Настройки профиля</small>
            </div>
            <ArrowUpRight className="profile-arrow" size={17} />
          </ProfileMenuButton>
        </SidebarFooter>
      </Sidebar>
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <MobileMenuButton />
            <span>{data.profile?.practice || "Моя практика"}</span>
            <span className="slash">/</span>
            <b>
              {
                {
                  profile: "Мой профиль",
                  calendar: "Расписание",
                  students: "Ученики",
                  invoices: "Счета и оплата",
                  packages: "Абонементы",
                  booking: "Свободные окна",
                  groups: "Групповые занятия",
                  analytics: "Статистика",
                  "student-profile": "Профиль ученика",
                }[view]
              }
            </b>
          </div>
          <span className="timezone">
            <Clock3 size={15} /> Москва, UTC+3
          </span>
        </header>
        <ViewTransition viewKey={view}>
          {![
            "student-profile",
            "profile",
            "analytics",
            "invoices",
            "packages",
            "groups",
          ].includes(view) && (
            <div className={`page-heading${view === "calendar" ? " page-heading--calendar" : ""}`}>
              <div>
                {view !== "calendar" && <div className="eyebrow">ПРОСТРАНСТВО ПРЕПОДАВАТЕЛЯ</div>}
                <h1>
                  {
                    {
                      profile: "Ваш профиль",
                      calendar: "Расписание",
                      students: "Ваши ученики",
                      invoices: "Занятия проведены. Всё посчитано.",
                      packages: "Оплаченные занятия под контролем",
                      booking: "Свободное время для учеников",
                      groups: "Групповые занятия",
                      analytics: "Ваша практика в цифрах",
                      "student-profile": profileStudent?.name || "Ученик",
                    }[view]
                  }
                  <span className="blue-dot">.</span>
                </h1>
                {view !== "calendar" && <p className="muted">
                  {
                    {
                      profile: "Личные данные и настройки новых занятий.",
                      calendar:
                        "Выберите день, чтобы увидеть занятия и управлять расписанием.",
                      students:
                        "Расписание, тарифы и ссылки для каждого ученика.",
                      invoices:
                        "Проведённые занятия и понятный счёт для каждого ученика.",
                      packages:
                        "Куплено, использовано и осталось — отдельно от денежного баланса.",
                      booking:
                        "Опубликуйте свободные окна на персональных страницах учеников.",
                      groups:
                        "Состав группы, общее расписание и расчёт для каждого участника.",
                      analytics:
                        "Начисления, поступления и нагрузка за выбранный период.",
                      "student-profile": profileStudent
                        ? `${profileStudent.subject || "Ученик"} · ${money(profileStudent.rate)} / ${profileStudent.mode === "hour" ? "час" : "занятие"}`
                        : "Данные ученика, занятия, оплаты и абонементы.",
                    }[view]
                  }
                </p>}
              </div>
              {view === "students" && (
                <button
                  className="primary"
                  onClick={() => openStudent()}
                  disabled={loading || !!error}
                >
                  <Plus size={18} />
                  Добавить ученика
                </button>
              )}
            </div>
          )}
          {error ? (
            <div className="panel error">
              <h2>Не удалось открыть расписание</h2>
              <p>{error}</p>
              <button className="secondary" onClick={reload}>
                Повторить
              </button>
              <a
                className="primary"
                href="/signin-with-chatgpt?return_to=/"
                target="_top"
              >
                Войти
              </a>
            </div>
          ) : loading ? (
            <div className="panel">Загружаем ваше пространство…</div>
          ) : (
            <>
              {data.demo && (
                <div className="demo-banner">
                  <span>
                    Демо-данные: вымышленные ученики и занятия. Можно
                    редактировать и проверять расчёты.
                  </span>
                  <button onClick={() => setConfirm("clear")}>
                    Начать с чистого листа <ArrowUpRight size={15} />
                  </button>
                </div>
              )}
              {view !== "student-profile" && !data.students.length && (
                <div className="empty-start">
                  <h2>Начнём с первого ученика</h2>
                  <p>
                    Добавьте имя и тариф, затем запланируйте занятие. Или
                    посмотрите, как всё работает, на примере.
                  </p>
                  <button className="primary" onClick={() => openStudent()}>
                    Добавить ученика
                  </button>
                  <button
                    className="secondary"
                    disabled={saving}
                    onClick={async () => {
                      await save(demoData());
                    }}
                  >
                    Посмотреть демо
                  </button>
                </div>
              )}
              {view === "calendar" && (
                <ScheduleView
                  data={data}
                  anchor={anchor}
                  onAnchorChange={setAnchor}
                  filter={filter}
                  onFilterChange={setFilter}
                  mode={mode}
                  onModeChange={setMode}
                  weekLessons={weekLessons}
                  onOpenLesson={openLesson}
                  onOpenStudent={openStudentProfile}
                  saving={saving}
                  onMarkDone={(l) => {
                    setLesson(l);
                    setModal("complete-lesson");
                  }}
                />
              )}
              {view === "packages" && (
                <LessonPackages
                  data={data}
                  save={save}
                  saving={saving}
                  onStudent={(id) => {
                    const student = data.students.find((s) => s.id === id);
                    if (student) openStudentProfile(student);
                  }}
                />
              )}
              {view === "booking" && (
                <BookingSlots
                  data={data}
                  save={save}
                  saving={saving}
                  onLesson={openLesson}
                  onHolidays={openHolidays}
                />
              )}
              {view === "groups" && (
                <Groups
                  data={data}
                  save={save}
                  saving={saving}
                  onStudent={openStudentProfile}
                  onLesson={openLesson}
                />
              )}
              {view === "analytics" && (
                <StatisticsDashboard
                  data={data}
                  onStudent={(id) => {
                    const student = data.students.find((s) => s.id === id);
                    if (student) openStudentProfile(student);
                  }}
                />
              )}
              {view === "students" && (
                <StudentDirectory
                  data={data}
                  save={save}
                  saving={saving}
                  onOpen={openStudentProfile}
                  onEdit={openStudent}
                  onLesson={newLessonForStudent}
                  onShare={(s) => {
                    setStudent(s);
                    setModal("share");
                  }}
                  onAdd={() => openStudent()}
                />
              )}
              {view === "student-profile" &&
                (profileStudent ? (
                  <StudentProfile
                    data={data}
                    student={profileStudent}
                    month={month}
                    save={save}
                    saving={saving}
                    onBack={closeStudentProfile}
                    onEdit={() => openStudent(profileStudent)}
                    onLesson={() => newLessonForStudent(profileStudent)}
                    onOpenLesson={openLesson}
                    onReschedule={(item) => {
                      openLesson(item);
                      setLesson({...item, status: "rescheduled"});
                      setRescheduleDate(shiftDate(item.date, 1));
                      setRescheduleStart(item.start);
                      setLessonTab("main");
                      setModal("lesson");
                    }}
                    onScheduleDate={(date) =>
                      newLessonForStudent(profileStudent, date)
                    }
                    onManageWeekly={(ruleId) => {
                      setWeeklyRuleId(ruleId);
                      setModal("weekly-manager");
                    }}
                    onManageSeries={(item) => {
                      openLesson(item);
                      setSeriesScope("future");
                      setModal("lesson");
                    }}
                    onInvoice={() => {
                      setStudent(profileStudent);
                      setModal("invoice");
                    }}
                    onShare={() => {
                      setStudent(profileStudent);
                      setModal("share");
                    }}
                    onMonthChange={setMonth}
                  />
                ) : (
                  <div className="panel error">
                    <h2>Ученик не найден</h2>
                    <button className="secondary" onClick={closeStudentProfile}>
                      К списку учеников
                    </button>
                  </div>
                ))}
              {view === "profile" && (
                <div className="teacher-settings-page">
                  <header className="teacher-settings-header">
                    <span>ЛИЧНЫЙ КАБИНЕТ</span>
                    <h1>
                      Настройки профиля<span className="brand-dot">.</span>
                    </h1>
                    <p>Ваши данные, параметры новых занятий и напоминания.</p>
                  </header>
                  <div className="teacher-settings-layout">
                    <nav
                      className="teacher-settings-nav"
                      aria-label="Разделы настроек"
                    >
                      <strong>Разделы</strong>
                      <a href="#teacher-identity">О преподавателе</a>
                      <a href="#teacher-lessons">Новые занятия</a>
                      <a href="#teacher-contacts">Контакты</a>
                      <a href="#teacher-telegram">Telegram</a>
                    </nav>
                    <div className="teacher-settings-content">
                      <TeacherProfileForm
                        data={data}
                        save={save}
                        saving={saving}
                      />
                      <TelegramSettings data={data} />
                    </div>
                  </div>
                </div>
              )}
              {view === "invoices" && (
                <>
                  <InvoiceWorkspace
                    data={data}
                    month={month}
                    onMonthChange={setMonth}
                    onStudent={openStudentProfile}
                    selectedIds={invoiceStudentIds}
                    onSelectedIdsChange={setInvoiceStudentIds}
                    save={save}
                    saving={saving}
                  />
                  <Payments
                    data={data}
                    month={month}
                    save={save}
                    saving={saving}
                  />
                </>
              )}
            </>
          )}
        </ViewTransition>
      </main>
      <Dialog open={!!modal} onOpenChange={(v) => !v && setModal("")}>
        <DialogContent
          className={
            modal === "invoice"
              ? "invoice-dialog"
              : modal === "student"
                ? "student-dialog"
                : modal === "complete-lesson"
                  ? "completion-dialog"
                  : modal === "lesson"
                    ? "lesson-dialog"
                    : modal === "lesson-card"
                      ? "lesson-card-dialog"
                      : ""
          }
        >
          <DialogTitle>
            {modal === "student"
              ? "Карточка ученика"
              : modal === "lesson"
                ? "Занятие"
                : modal === "lesson-card"
                  ? "Занятие"
                  : modal === "complete-lesson"
                    ? "Результат занятия"
                    : modal === "weekly-manager"
                      ? "Еженедельное расписание"
                      : modal === "share"
                        ? "Ссылки и доступ"
                        : modal === "holidays"
                          ? "Каникулы"
                          : "Счёт за занятия"}
          </DialogTitle>
          <DialogDescription>
            {modal === "student"
              ? "Контакты ученика и тариф по умолчанию."
              : modal === "lesson"
                ? "Дата и время по Москве (UTC+3)."
                : modal === "lesson-card"
                  ? "Подробности и действия с занятием."
                  : modal === "complete-lesson"
                    ? "Выберите результат. Оценка и подробный итог необязательны."
                    : modal === "weekly-manager"
                      ? "Измените будущие занятия или уберите все запланированные сразу."
                      : modal === "share"
                        ? "Персональная ссылка ученика и отдельное приглашение в кабинет родителя."
                        : modal === "holidays"
                          ? "Запланированные занятия будут убраны из расписания без статуса «Отменено». Проведённые занятия и оплаты не изменятся."
                          : "История занятий и расчёт за выбранный месяц."}
          </DialogDescription>
          {modal === "holidays" &&
            (() => {
              const affected = data.lessons.filter(
                (l) =>
                  l.status === "planned" &&
                  l.date >= holidayFrom &&
                  l.date <= holidayTo,
              );
              const count = affected.length;
              const countLabel = `${count} ${count % 10 === 1 && count % 100 !== 11 ? "занятие" : [2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100) ? "занятия" : "занятий"}`;
              const formatHolidayDate = (value: string) =>
                value
                  ? new Date(value + "T12:00:00").toLocaleDateString("ru-RU", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : "Не выбрана";
              const valid =
                !!holidayFrom &&
                !!holidayTo &&
                holidayFrom <= holidayTo &&
                count > 0;
              return (
                <div className="edit-form holiday-form">
                  <div className="form-row">
                    <label>
                      С даты
                      <DateField
                        aria-label="Начало каникул"
                        value={holidayFrom}
                        onChange={(e) => setHolidayFrom(e.target.value)}
                      />
                    </label>
                    <label>
                      По дату
                      <DateField
                        aria-label="Конец каникул"
                        value={holidayTo}
                        onChange={(e) => setHolidayTo(e.target.value)}
                      />
                    </label>
                  </div>
                  <section className="holiday-impact" aria-live="polite">
                    <div>
                      <span>Период</span>
                      <strong>{formatHolidayDate(holidayFrom)} — {formatHolidayDate(holidayTo)}</strong>
                    </div>
                    <div>
                      <span>Область</span>
                      <strong>Все ученики и группы</strong>
                    </div>
                    <div>
                      <span>Будет убрано</span>
                      <strong>{countLabel}</strong>
                    </div>
                  </section>
                  {affected.length > 0 ? (
                    <div className="holiday-preview" aria-label="Занятия, которые будут убраны">
                      {affected.slice(0, 6).map((item) => (
                        <div key={item.id}>
                          <span>{new Date(item.date + "T12:00:00").toLocaleDateString("ru-RU", { day: "numeric", month: "short" })} · {item.start}</span>
                          <strong>{item.groupId ? data.groups?.find((group) => group.id === item.groupId)?.name || "Групповое занятие" : data.students.find((entry) => entry.id === item.studentId)?.name || "Ученик"}</strong>
                        </div>
                      ))}
                      {affected.length > 6 && <p>И ещё {affected.length - 6}</p>}
                    </div>
                  ) : (
                    <p className="holiday-empty">В этом периоде нет запланированных занятий.</p>
                  )}
                  <p className="fineprint">Занятия исчезнут из расписания и не появятся в истории как отменённые. Проведённые занятия, начисления и оплаты сохранятся.</p>
                  <div className="form-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setModal("")}
                    >
                      Отмена
                    </button>
                    <button
                      type="button"
                      className="primary"
                      disabled={!valid || saving}
                      onClick={async () => {
                        if (
                          await save(
                            removeLessonsInRange(data, holidayFrom, holidayTo),
                          )
                        ) {
                          setModal("");
                          toast.success(`${countLabel} убрано из расписания`);
                        }
                      }}
                    >
                      Убрать {countLabel} на время каникул
                    </button>
                  </div>
                </div>
              );
            })()}
          {modal === "student" && student && (
            <form
              className="edit-form student-edit-form"
              onSubmit={submitStudent}
            >
              <div className="student-avatar-editor">
                <div className={"student-avatar-preview c" + student.color}>
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Фото ученика" />
                  ) : (
                    initials(student.name || "У")
                  )}
                </div>
                <div className="student-avatar-controls">
                  <b>Фото ученика</b>
                  <p className="muted">
                    Фото будет видно в списке, календаре и профиле ученика.
                  </p>
                  {editingStudent && (
                    <div className="student-avatar-actions">
                      <label className="avatar-upload-button">
                        <Plus size={15} />
                        {avatarPreview ? "Заменить фото" : "Добавить фото"}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={chooseAvatar}
                        />
                      </label>
                      {avatarPreview && (
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => {
                            setAvatarDraft("");
                            setAvatarPreview("");
                          }}
                        >
                          Удалить фото
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <label>
                Имя ученика
                <input
                  disabled={!editingStudent}
                  required
                  maxLength={100}
                  value={student.name}
                  onChange={(e) =>
                    setStudent({ ...student, name: e.target.value })
                  }
                  placeholder="Например, Алиса Смирнова"
                />
              </label>
              <label>
                Дата рождения · необязательно
                <input
                  disabled={!editingStudent}
                  type="date"
                  max={dayKey(moscowNow())}
                  value={student.birthDate || ""}
                  onChange={(e) =>
                    setStudent({ ...student, birthDate: e.target.value })
                  }
                />
              </label>
              <label>
                Предмет или направление
                <input
                  disabled={!editingStudent}
                  value={student.subject}
                  onChange={(e) =>
                    setStudent({ ...student, subject: e.target.value })
                  }
                  placeholder="Английский · B1"
                />
              </label>
              <div className="form-row student-lesson-defaults">
                <label>
                  {student.mode === "hour"
                    ? "Тариф за час, ₽"
                    : "Стоимость занятия, ₽"}
                  <input
                    disabled={!editingStudent}
                    required
                    type="number"
                    min="0"
                    max="1000000"
                    step="0.01"
                    value={student.rate}
                    onChange={(e) =>
                      setStudent({ ...student, rate: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Способ расчёта
                  <Picker
                    disabled={!editingStudent}
                    value={student.mode}
                    onChange={(v) => setStudent({ ...student, mode: v as any })}
                    items={[
                      { id: "hour", name: "За час (60 минут)" },
                      { id: "lesson", name: "За занятие" },
                    ]}
                  />
                </label>
                <label>
                  Длительность, мин
                  <input
                    disabled={!editingStudent}
                    required
                    type="number"
                    min="5"
                    max="720"
                    step="1"
                    value={student.minutes ?? data.profile?.minutes ?? 60}
                    onChange={(e) =>
                      setStudent({
                        ...student,
                        minutes: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label>
                  Цвет в расписании
                  <Picker
                    disabled={!editingStudent}
                    value={String(student.color)}
                    onChange={(v) =>
                      setStudent({ ...student, color: Number(v) })
                    }
                    items={[
                      { id: "0", name: "Фиолетовый" },
                      { id: "1", name: "Зелёный" },
                      { id: "2", name: "Персиковый" },
                      { id: "3", name: "Синий" },
                    ]}
                  />
                </label>
              </div>
              <details
                className="student-extra"
                open={!editingStudent || undefined}
              >
                <summary>
                  Контакты и обучение <span>Необязательно</span>
                </summary>
                <div className="edit-form">
                  <div className="form-row">
                    <label>
                      Телефон ученика
                      <input
                        disabled={!editingStudent}
                        type="tel"
                        maxLength={100}
                        value={student.phone || ""}
                        onChange={(e) =>
                          setStudent({ ...student, phone: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Email ученика
                      <input
                        disabled={!editingStudent}
                        type="email"
                        maxLength={200}
                        value={student.email || ""}
                        onChange={(e) =>
                          setStudent({ ...student, email: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  <div className="form-row">
                    <label>
                      Имя родителя
                      <input
                        disabled={!editingStudent}
                        maxLength={100}
                        value={student.parentName || ""}
                        onChange={(e) =>
                          setStudent({ ...student, parentName: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Телефон родителя
                      <input
                        disabled={!editingStudent}
                        type="tel"
                        maxLength={100}
                        value={student.parentPhone || ""}
                        onChange={(e) =>
                          setStudent({
                            ...student,
                            parentPhone: e.target.value,
                          })
                        }
                      />
                    </label>
                  </div>
                  <label>
                    Программа и материалы обучения
                    <textarea
                      disabled={!editingStudent}
                      maxLength={2000}
                      value={student.learning || ""}
                      placeholder="Учебник, класс, уровень"
                      onChange={(e) =>
                        setStudent({ ...student, learning: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Цели и пожелания
                    <textarea
                      disabled={!editingStudent}
                      maxLength={2000}
                      value={student.goals || ""}
                      placeholder="Что ученик хочет освоить"
                      onChange={(e) =>
                        setStudent({ ...student, goals: e.target.value })
                      }
                    />
                  </label>
                  <p className="fineprint">
                    Эти сведения видны только преподавателю.
                  </p>
                </div>
              </details>
              <label className="check-label">
                <Checkbox
                  disabled={!editingStudent}
                  checked={!!student.shareFinance}
                  onCheckedChange={(v) =>
                    setStudent({ ...student, shareFinance: !!v })
                  }
                />
                Показывать ученику его баланс, начисления и оплаты
              </label>
              <p className="fineprint">
                По персональной ссылке видны только финансы этого ученика.
                Комментарии к платежам остаются личными.
              </p>
              <label>
                Ссылка на видеовстречу
                <input
                  disabled={!editingStudent}
                  type="url"
                  pattern="https://.*"
                  value={student.meeting}
                  onChange={(e) =>
                    setStudent({ ...student, meeting: e.target.value })
                  }
                  placeholder="https://…"
                />
              </label>
              <label>
                Ссылка на материалы
                <input
                  disabled={!editingStudent}
                  type="url"
                  pattern="https://.*"
                  value={student.materials}
                  onChange={(e) =>
                    setStudent({ ...student, materials: e.target.value })
                  }
                  placeholder="Google Диск, Яндекс Диск или другой сервис"
                />
              </label>
              <div className="form-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setFilter(student.id);
                    setView("calendar");
                    setMode("week");
                    setModal("");
                  }}
                >
                  Расписание ученика
                </button>
                {editingStudent ? (
                  <>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        setStudent(studentDraft);
                        setAvatarDraft(null);
                        setAvatarPreview(
                          studentDraft?.avatar
                            ? avatarUrl(studentDraft.avatar)
                            : "",
                        );
                        setEditingStudent(false);
                        if (!data.students.some((s) => s.id === student.id))
                          setModal("");
                      }}
                    >
                      Отмена
                    </button>
                    <button type="submit" className="primary" disabled={saving}>
                      {saving ? "Сохраняем…" : "Сохранить ученика"}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      setStudentDraft(student);
                      setEditingStudent(true);
                    }}
                  >
                    <Pencil size={16} />
                    Изменить данные
                  </button>
                )}
                {!editingStudent &&
                  data.students.some((s) => s.id === student.id) && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setModal("share")}
                    >
                      <Link2 size={16} />
                      Ссылка
                    </button>
                  )}
              </div>
            </form>
          )}
          {modal === "complete-lesson" &&
            lesson &&
            data.students.find((s) => s.id === lesson.studentId) && (
              <LessonCompletion
                key={lesson.id}
                lesson={lesson}
                student={data.students.find((s) => s.id === lesson.studentId)!}
                saving={saving}
                onCancel={() => setModal("")}
                onSave={async ({
                  outcome,
                  patch,
                  paymentAmount,
                  newDate,
                  newStart,
                }) => {
                  const current = data.lessons.find((l) => l.id === lesson.id);
                  if (!current || current.status !== "planned") {
                    toast.error("Статус занятия изменился. Обновите страницу.");
                    return;
                  }
                  if (outcome === "rescheduled") {
                    try {
                      if (
                        await save(
                          rescheduleLesson(
                            data,
                            {
                              ...current,
                              status: "rescheduled",
                              rescheduledBy: "unspecified",
                            },
                            newDate || "",
                            newStart || "",
                          ),
                        )
                      ) {
                        setModal("");
                        toast.success("Занятие перенесено");
                      }
                    } catch (error) {
                      toast.error(
                        error instanceof Error
                          ? error.message
                          : "Не удалось перенести занятие",
                      );
                    }
                    return;
                  }
                  if (
                    paymentAmount !== undefined &&
                    (!Number.isFinite(paymentAmount) ||
                      paymentAmount <= 0 ||
                      paymentAmount > 12000000)
                  ) {
                    toast.error("Проверьте сумму платежа");
                    return;
                  }
                  const payment =
                    paymentAmount === undefined
                      ? []
                      : [
                          {
                            id: crypto.randomUUID(),
                            studentId: current.studentId,
                            date: dayKey(moscowNow()),
                            amount: paymentAmount,
                            note: "Оплата после занятия " + current.date,
                          },
                        ];
                  const status = outcome === "absent_free" ? "done" : outcome;
                  const updated = {
                    ...current,
                    ...patch,
                    status,
                    attendance:
                      outcome === "absent_free"
                        ? {
                            ...current.attendance,
                            [current.studentId]: "absent_free" as const,
                          }
                        : outcome === "done"
                          ? {
                              ...current.attendance,
                              [current.studentId]: "present" as const,
                            }
                          : current.attendance,
                  };
                  if (
                    await save({
                      ...data,
                      lessons: data.lessons.map((item) =>
                        item.id === lesson.id ? updated : item,
                      ),
                      payments: [...(data.payments || []), ...payment],
                    })
                  ) {
                    setModal("");
                    toast.success(
                      outcome === "done"
                        ? payment.length
                          ? "Занятие завершено, платёж записан"
                          : "Занятие завершено"
                        : "Результат занятия сохранён",
                    );
                  }
                }}
              />
            )}
          {modal === "weekly-manager" &&
            data.weeklyRules?.find((rule) => rule.id === weeklyRuleId) && (
              <WeeklyScheduleManager
                key={weeklyRuleId}
                rule={
                  data.weeklyRules.find((rule) => rule.id === weeklyRuleId)!
                }
                data={data}
                save={save}
                saving={saving}
                onClose={() => setModal("")}
              />
            )}
          {modal === "lesson-card" && lesson && (
            <div className="lesson-card-dialog-body">
              <div className="lesson-card-head">
                <div>
                  <span>УЧЕНИК И ВРЕМЯ</span>
                  <strong>
                    {lesson.groupId
                      ? data.groups?.find((g) => g.id === lesson.groupId)
                          ?.name || "Групповое занятие"
                      : data.students.find((s) => s.id === lesson.studentId)
                          ?.name || "Ученик"}
                  </strong>
                  <p>
                    {shortDate(lesson.date)} · {lesson.start}–{endTime(lesson)}{" "}
                    · {lesson.minutes} мин
                  </p>
                </div>
                <span className="lesson-card-status">
                  {
                    {
                      planned: "Запланировано",
                      done: "Проведено",
                      cancelled: "Отменено",
                      missed_paid: "Неявка · к оплате",
                      rescheduled: "Перенесено",
                    }[lesson.status]
                  }
                </span>
              </div>
              <div className="lesson-card-facts">
                <div>
                  <span>Стоимость</span>
                  <strong>{money(lessonTotal(lesson))}</strong>
                </div>
                <div>
                  <span>Расчёт</span>
                  <strong>
                    {lesson.mode === "hour" ? "За час" : "За занятие"}
                  </strong>
                </div>
                {lesson.groupId && (
                  <div>
                    <span>Участники</span>
                    <strong>{lesson.participantIds?.length || 1}</strong>
                  </div>
                )}
              </div>
              {lesson.homework && (
                <div className="lesson-card-text">
                  <span>Домашнее задание</span>
                  <p>{lesson.homework}</p>
                </div>
              )}
              {lesson.note && (
                <div className="lesson-card-text">
                  <span>Личная заметка</span>
                  <p>{lesson.note}</p>
                </div>
              )}
              <div className="lesson-card-actions">
                {lesson.status === "planned" && (
                  <button
                    type="button"
                    className="primary"
                    onClick={() => setModal("complete-lesson")}
                  >
                    <Check size={16} />
                    Завершить занятие
                  </button>
                )}
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setLessonTab("main");
                    setModal("lesson");
                  }}
                >
                  Изменить занятие
                </button>
                {lesson.status === "planned" && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setLesson({ ...lesson, status: "rescheduled" });
                      setRescheduleDate(shiftDate(lesson.date, 1));
                      setRescheduleStart(lesson.start);
                      setLessonTab("main");
                      setModal("lesson");
                    }}
                  >
                    <ArrowRightLeft size={16} />
                    Перенести
                  </button>
                )}
              </div>
              {lesson.status === "planned" && (
                <button
                  type="button"
                  className="lesson-card-cancel"
                  onClick={() => {
                    setLesson({ ...lesson, status: "cancelled" });
                    setModal("lesson");
                  }}
                >
                  Отменить занятие
                </button>
              )}
            </div>
          )}
          {modal === "lesson" && lesson && (
            <form
              className="edit-form"
              onChange={() => lessonConflicts.length && setLessonConflicts([])}
              onSubmit={submitLesson}
            >
              <div
                className="lesson-tabs"
                role="tablist"
                aria-label="Поля занятия"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={lessonTab === "main"}
                  className={lessonTab === "main" ? "selected" : ""}
                  onClick={() => setLessonTab("main")}
                >
                  Основное
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lessonTab === "details"}
                  className={lessonTab === "details" ? "selected" : ""}
                  onClick={() => setLessonTab("details")}
                >
                  Дополнительно
                </button>
              </div>
              <div
                className="lesson-tab-panel"
                role="tabpanel"
                hidden={lessonTab !== "main"}
              >
                {!data.lessons.some((item) => item.id === lesson.id) ? (
                  <label>
                    Ученик или группа
                    <Picker
                      value={
                        lesson.groupId
                          ? "group:" + lesson.groupId
                          : lesson.studentId
                            ? "student:" + lesson.studentId
                            : ""
                      }
                      placeholder="Выберите ученика или группу"
                      onChange={(value) => {
                        if (value.startsWith("group:")) {
                          const group = data.groups?.find(
                            (item) => item.id === value.slice(6),
                          );
                          const first = data.students.find(
                            (item) => item.id === group?.studentIds[0],
                          );
                          if (!group || !first) return;
                          setLesson({
                            ...lesson,
                            studentId: first.id,
                            participantIds: [...group.studentIds],
                            groupId: group.id,
                            rate: first.rate,
                            mode: first.mode,
                            minutes: data.profile?.minutes ?? 60,
                            attendance: undefined,
                            packageRefs: undefined,
                            packagePrices: undefined,
                          });
                        } else {
                          const selected = data.students.find(
                            (item) => item.id === value.slice(8),
                          );
                          if (!selected) return;
                          const { groupId, participantIds, ...individual } =
                            lesson;
                          setLesson({
                            ...individual,
                            studentId: selected.id,
                            rate: selected.rate,
                            mode: selected.mode,
                            minutes:
                              selected.minutes ?? data.profile?.minutes ?? 60,
                            attendance: undefined,
                            packageRefs: undefined,
                            packagePrices: undefined,
                          });
                        }
                      }}
                      items={[
                        ...data.students.map((item) => ({
                          id: "student:" + item.id,
                          name: item.name,
                        })),
                        ...(data.groups || []).map((group) => ({
                          id: "group:" + group.id,
                          name:
                            "Группа · " +
                            group.name +
                            " (" +
                            group.studentIds.length +
                            ")",
                        })),
                      ]}
                    />
                  </label>
                ) : lesson.groupId ? (
                  <p className="fineprint">
                    Группа:{" "}
                    {
                      data.groups?.find((group) => group.id === lesson.groupId)
                        ?.name
                    }{" "}
                    · Участников: {lesson.participantIds?.length}. Изменения
                    времени и статуса относятся ко всей группе.
                  </p>
                ) : (
                  <label>
                    Ученик
                    <Picker
                      value={lesson.studentId}
                      onChange={(value) => {
                        const selected = data.students.find(
                          (item) => item.id === value,
                        )!;
                        setLesson({
                          ...lesson,
                          studentId: value,
                          rate: selected.rate,
                          mode: selected.mode,
                          attendance: undefined,
                          packageRefs: undefined,
                          packagePrices: undefined,
                        });
                      }}
                      items={data.students.map((item) => ({
                        id: item.id,
                        name: item.name,
                      }))}
                    />
                  </label>
                )}
                {lesson.groupId && (
                  <div className="group-lesson-summary">
                    <strong>
                      {data.groups?.find((group) => group.id === lesson.groupId)
                        ?.name || "Групповое занятие"}
                    </strong>
                    <span>
                      {(lesson.participantIds || [])
                        .map(
                          (id) =>
                            data.students.find((item) => item.id === id)?.name,
                        )
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    <small>
                      Одно занятие в расписании. После проведения оно появится у
                      каждого участника; тариф и посещаемость учитываются
                      отдельно.
                    </small>
                  </div>
                )}
                <div className="form-row">
                  <label>
                    Дата
                    <DateField
                      required
                      min={
                        !data.lessons.some((item) => item.id === lesson.id)
                          ? today
                          : undefined
                      }
                      value={lesson.date}
                      onChange={(e) =>
                        setLesson({ ...lesson, date: e.target.value })
                      }
                    />
                  </label>
                  {(repeat === "once" ||
                    data.lessons.some((item) => item.id === lesson.id)) && (
                    <label>
                      Начало
                      <TimeField
                        required
                        value={lesson.start}
                        onChange={(e) =>
                          setLesson({ ...lesson, start: e.target.value })
                        }
                      />
                    </label>
                  )}
                </div>
                {!data.lessons.some((l) => l.id === lesson.id) && (
                  <WeeklyLessonPicker
                    date={lesson.date}
                    start={lesson.start}
                    repeat={repeat}
                    times={weekdayTimes}
                    onRepeatChange={(value) => {
                      setLessonConflicts([]);
                      setRepeat(value);
                    }}
                    onTimesChange={(value) => {
                      setLessonConflicts([]);
                      setWeekdayTimes(value);
                    }}
                    onStartChange={(start) => {
                      setLessonConflicts([]);
                      setLesson({ ...lesson, start });
                    }}
                  />
                )}
                {lesson.weeklyRuleId && (
                  <p className="fineprint">
                    Еженедельное занятие. Изменения этого занятия не затронут
                    следующие недели.
                  </p>
                )}
                {lesson.seriesId && (
                  <>
                    <p className="fineprint">Занятие из серии.</p>
                    {lesson.status === "planned" && (
                      <>
                        <label>
                          Область изменений
                          <Picker
                            value={seriesScope}
                            onChange={(v) =>
                              setSeriesScope(v as "single" | "future")
                            }
                            items={[
                              { id: "single", name: "Только это занятие" },
                              { id: "future", name: "Это и будущие занятия" },
                            ]}
                          />
                        </label>
                        {seriesScope === "future" && (
                          <p className="fineprint">
                            Параметры копируются на все будущие запланированные
                            занятия серии. При переносе даты или времени
                            меняются будущие повторы только этого дня недели;
                            остальные дни и их время сохраняются.
                          </p>
                        )}
                      </>
                    )}
                  </>
                )}
                <div className="form-row">
                  <DurationInput
                    key={lesson.id + "plan"}
                    label="Плановая длительность"
                    minutes={lesson.minutes}
                    onChange={(minutes) => setLesson({ ...lesson, minutes })}
                  />
                  <label>
                    {lesson.groupId
                      ? lesson.mode === "hour"
                        ? "Тариф за участника в час, ₽"
                        : "Стоимость занятия для участника, ₽"
                      : lesson.mode === "hour"
                        ? "Тариф за час, ₽"
                        : "Стоимость занятия, ₽"}
                    <input
                      type="number"
                      required
                      min="0"
                      max="1000000"
                      step="0.01"
                      value={lesson.rate}
                      onChange={(e) =>
                        setLesson({ ...lesson, rate: Number(e.target.value) })
                      }
                    />
                  </label>
                </div>
                <p className="lesson-time-summary">
                  Время занятия: <strong>{lesson.start}–{endTime(lesson)}</strong>
                  {" · "}
                  {lesson.minutes} мин
                </p>
                {lesson.status === "done" && (
                  <DurationInput
                    key={lesson.id + "actual"}
                    label="Фактически занимались"
                    minutes={lesson.actualMinutes ?? lesson.minutes}
                    onChange={(actualMinutes) =>
                      setLesson({ ...lesson, actualMinutes })
                    }
                  />
                )}
                <div className="form-row">
                  <label>
                    Статус занятия
                    <Picker
                      value={lesson.status}
                      onChange={(v) => {
                        setLesson({
                          ...lesson,
                          status: v as Lesson["status"],
                          paid: v === "done" ? lesson.paid : false,
                          ...(v === "missed_paid"
                            ? {
                                actualMinutes: undefined,
                                attendance: undefined,
                              }
                            : {}),
                        });
                        if (v === "missed_paid") setRepeat("once");
                        if (v === "rescheduled") {
                          setRepeat("once");
                          setSeriesScope("single");
                          if (!rescheduleDate)
                            setRescheduleDate(shiftDate(lesson.date, 1));
                          setRescheduleStart(lesson.start);
                        }
                      }}
                      disabled={
                        !!lesson.rescheduledToId &&
                        !!data.lessons.find(
                          (item) => item.id === lesson.rescheduledToId,
                        )
                      }
                      items={[
                        { id: "planned", name: "Запланировано" },
                        { id: "done", name: "Проведено" },
                        { id: "cancelled", name: "Отменено" },
                        {
                          id: "missed_paid",
                          name: "Неявка ученика · к оплате",
                        },
                        { id: "rescheduled", name: "Перенесён" },
                      ]}
                    />
                  </label>
                </div>
                {lesson.status === "missed_paid" && (
                  <p className="missed-paid-help">
                    Занятие не состоялось по причине неявки ученика. Стоимость по
                    запланированной длительности попадёт в счёт; если выбран
                    абонемент, занятие спишется из него.
                    {lesson.groupId
                      ? " Для группы статус применяется ко всем участникам."
                      : ""}
                  </p>
                )}
                {lesson.status === "rescheduled" && (
                  <div className="rescheduled-panel">
                    <strong>Новая дата занятия</strong>
                    <label>
                      Причина переноса
                      <Picker
                        value={lesson.rescheduledBy || "unspecified"}
                        onChange={(value) =>
                          setLesson({
                            ...lesson,
                            rescheduledBy: value as Lesson["rescheduledBy"],
                          })
                        }
                        items={[
                          { id: "unspecified", name: "Не указана" },
                          { id: "student", name: "По просьбе ученика" },
                          {
                            id: "teacher",
                            name: "По инициативе преподавателя",
                          },
                        ]}
                      />
                    </label>
                    <div className="form-row">
                      <label>
                        Перенести на
                        <DateField
                          required
                          value={rescheduleDate}
                          onChange={(e) => setRescheduleDate(e.target.value)}
                        />
                      </label>
                      <label>
                        Время начала
                        <TimeField
                          required
                          value={rescheduleStart}
                          onChange={(e) => setRescheduleStart(e.target.value)}
                        />
                      </label>
                    </div>
                    <p>
                      Исходное занятие останется в истории. На выбранную дату
                      появится запланированное занятие.
                      {!!lesson.rescheduledToId &&
                        " Повторное сохранение обновит связанную запись."}
                    </p>
                    {reschedulePackageInvalid && (
                      <p className="reschedule-package-note">
                        Абонемент не действует на выбранную дату. Новое занятие
                        сохранится без пакета.
                      </p>
                    )}
                  </div>
                )}
                {lesson.status === "planned" && !!lesson.moves?.length && (
                  <p className="rescheduled-help">
                    Перенесён с {shortDate(lesson.moves[lesson.moves.length - 1].fromDate)}
                    , {lesson.moves[lesson.moves.length - 1].fromStart}. Занятие
                    запланирован на новую дату.
                  </p>
                )}
                {lesson.status === "done" && (
                  <fieldset className="weekday-selector">
                    <legend>Посещаемость и начисления</legend>
                    <p className="fineprint">
                      Отметьте каждого участника. Пропуск без оплаты исключается
                      из счёта, с оплатой — начисляется по тарифу.
                    </p>
                    {lesson.groupId && (
                      <p className="group-attendance-summary">
                        Отмечено{" "}
                        {
                          Object.keys(lesson.attendance || {}).filter((id) =>
                            (lesson.participantIds || []).includes(id),
                          ).length
                        }{" "}
                        из {lesson.participantIds?.length || 1} · Присутствовали{" "}
                        {
                          (lesson.participantIds || [lesson.studentId]).filter(
                            (id) => lesson.attendance?.[id] === "present",
                          ).length
                        }{" "}
                        · Отсутствовали{" "}
                        {
                          (lesson.participantIds || [lesson.studentId]).filter(
                            (id) =>
                              lesson.attendance?.[id]?.startsWith("absent_"),
                          ).length
                        }
                      </p>
                    )}
                    {(lesson.participantIds || [lesson.studentId]).map((id) => (
                      <label key={id}>
                        {data.students.find((s) => s.id === id)?.name}
                        <Picker
                          value={
                            lesson.attendance?.[id] ||
                            (lesson.groupId ? "unmarked" : "present")
                          }
                          onChange={(v) => {
                            const attendance = { ...lesson.attendance };
                            if (v === "unmarked") delete attendance[id];
                            else attendance[id] = v as any;
                            setLesson({ ...lesson, attendance });
                          }}
                          items={[
                            ...(lesson.groupId
                              ? [{ id: "unmarked", name: "Не отмечено" }]
                              : []),
                            { id: "present", name: "Присутствовал" },
                            {
                              id: "absent_free",
                              name: "Отсутствовал · без оплаты",
                            },
                            {
                              id: "absent_paid",
                              name: "Отсутствовал · с оплатой",
                            },
                          ]}
                        />
                        <small>
                          {lesson.groupId && !lesson.attendance?.[id]
                            ? "—"
                            : money(studentAmount(lesson, id))}
                        </small>
                      </label>
                    ))}
                  </fieldset>
                )}
                {!!lesson.moves?.length && (
                  <details className="student-extra">
                    <summary>История переносов · {lesson.moves.length}</summary>
                    {lesson.moves.map((m, i) => (
                      <p className="fineprint" key={i}>
                        {shortDate(m.fromDate)} {m.fromStart} → {shortDate(m.toDate)} {m.toStart}
                      </p>
                    ))}
                  </details>
                )}
              </div>
              <div
                className="lesson-tab-panel lesson-details-panel"
                role="tabpanel"
                hidden={lessonTab !== "details"}
              >
                {(data.packages || []).some(
                  (p) =>
                    (lesson.participantIds || [lesson.studentId]).includes(
                      p.studentId,
                    ) &&
                    p.minutes === lesson.minutes &&
                    p.starts <= lesson.date &&
                    p.expires >= lesson.date,
                ) || !!Object.keys(lesson.packageRefs || {}).length ? (
                  <fieldset className="weekday-selector">
                    <legend>Оплата из пакета</legend>
                    {(lesson.participantIds || [lesson.studentId]).map((id) => (
                      <label key={id}>
                        {data.students.find((s) => s.id === id)?.name}
                        <Picker
                          disabled={
                            !!lesson.seriesId && seriesScope === "future"
                          }
                          value={lesson.packageRefs?.[id] || "none"}
                          onChange={(pid) => {
                            const refs = { ...lesson.packageRefs },
                              prices = { ...lesson.packagePrices };
                            if (pid === "none") {
                              delete refs[id];
                              delete prices[id];
                            } else {
                              const p = data.packages!.find(
                                (p) => p.id === pid,
                              )!;
                              refs[id] = p.id;
                              prices[id] = p.unitPrice;
                            }
                            setLesson({
                              ...lesson,
                              packageRefs: refs,
                              packagePrices: prices,
                            });
                          }}
                          items={[
                            { id: "none", name: "Обычный тариф занятия" },
                            ...(data.packages || [])
                              .filter(
                                (p) =>
                                  p.studentId === id &&
                                  p.minutes === lesson.minutes &&
                                  p.starts <= lesson.date &&
                                  p.expires >= lesson.date,
                              )
                              .map((p) => ({
                                id: p.id,
                                name: `${p.name} · ${packageUsage({ ...data, lessons: data.lessons.filter((l) => l.id !== lesson.id) }, p).available} доступно`,
                              })),
                          ]}
                        />
                      </label>
                    ))}
                    <p className="fineprint">
                      {lesson.seriesId && seriesScope === "future"
                        ? "Пакеты и их цены сохраняются отдельно для каждого занятия серии. Чтобы изменить пакет, выберите «Только это занятие»."
                        : "Показаны пакеты с подходящей датой и плановой длительностью. Цена выбранного пакета заменяет тариф занятия для этого ученика."}
                    </p>
                  </fieldset>
                ) : null}
                <label>
                  Способ расчёта
                  <Picker
                    value={lesson.mode}
                    onChange={(v) => setLesson({ ...lesson, mode: v as any })}
                    items={[
                      { id: "hour", name: "За час (60 минут)" },
                      { id: "lesson", name: "За занятие" },
                    ]}
                  />
                </label>
                <label>
                  Домашнее задание · видно ученику
                  <textarea
                    value={lesson.homework || ""}
                    maxLength={4000}
                    placeholder="Что подготовить к следующему занятию"
                    onChange={(e) =>
                      setLesson({ ...lesson, homework: e.target.value })
                    }
                  />
                </label>
                {!lesson.homework?.trim() && previousHomework && (
                  <div className="homework-repeat">
                    <div>
                      <strong>
                        Задание от {shortDate(previousHomework.date)}
                      </strong>
                      <p>{previousHomework.homework}</p>
                    </div>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        setLesson({
                          ...lesson,
                          homework: previousHomework.homework,
                        })
                      }
                    >
                      Повторить задание
                    </button>
                  </div>
                )}
                <label>
                  Личная заметка · только для вас
                  <textarea
                    value={lesson.note}
                    maxLength={2000}
                    onChange={(e) =>
                      setLesson({ ...lesson, note: e.target.value })
                    }
                  />
                </label>
                {lesson.status === "done" && !lesson.groupId && (
                  <div className="lesson-progress-editor">
                    <label>
                      Оценка занятия (1–5)
                      <input
                        type="number"
                        min="1"
                        max="5"
                        value={lesson.rating ?? ""}
                        onChange={(e) =>
                          setLesson({
                            ...lesson,
                            rating: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                      />
                    </label>
                    <label>
                      Прогресс по теме (0–100%)
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={lesson.progress ?? ""}
                        onChange={(e) =>
                          setLesson({
                            ...lesson,
                            progress:
                              e.target.value !== ""
                                ? Number(e.target.value)
                                : undefined,
                          })
                        }
                      />
                    </label>
                    <label className="lesson-summary-share">
                      <input
                        type="checkbox"
                        checked={!!lesson.shareProgress}
                        disabled={
                          lesson.rating === undefined &&
                          lesson.progress === undefined
                        }
                        onChange={(e) =>
                          setLesson({
                            ...lesson,
                            shareProgress: e.target.checked,
                          })
                        }
                      />
                      <span>Показать оценку и прогресс ученику</span>
                    </label>
                  </div>
                )}
                {lesson.status === "done" && (
                  <div className="lesson-summary-editor">
                    <label>
                      Короткий итог занятия
                      <textarea
                        value={lesson.summary || ""}
                        maxLength={1000}
                        placeholder="Что прошли и что повторить к следующему занятию"
                        onChange={(e) =>
                          setLesson({
                            ...lesson,
                            summary: e.target.value,
                            shareSummary: e.target.value.trim()
                              ? lesson.shareSummary
                              : false,
                          })
                        }
                      />
                    </label>
                    <label className="lesson-summary-share">
                      <input
                        type="checkbox"
                        checked={!!lesson.shareSummary}
                        disabled={!lesson.summary?.trim()}
                        onChange={(e) =>
                          setLesson({
                            ...lesson,
                            shareSummary: e.target.checked,
                          })
                        }
                      />
                      <span>
                        Показать итог ученику на его странице
                        {lesson.groupId ? " · увидят все участники группы" : ""}
                      </span>
                    </label>
                  </div>
                )}
              </div>
              <div className="cost-preview">
                <span>
                  {lesson.status === "cancelled" ||
                  lesson.status === "rescheduled"
                    ? "Без начисления"
                    : lesson.groupId
                      ? groupCostBreakdown(lesson)
                      : lesson.mode === "hour"
                        ? `${money(lesson.rate)} за час × ${lesson.status === "done" ? (lesson.actualMinutes ?? lesson.minutes) : lesson.minutes} мин / 60`
                        : `${money(lesson.rate)} за занятие`}
                </span>
                <b>
                  {lesson.groupId &&
                  lesson.status === "done" &&
                  !groupAttendanceComplete(lesson)
                    ? "—"
                    : money(
                        lesson.status === "cancelled" ||
                          lesson.status === "rescheduled"
                          ? 0
                          : lessonTotal(lesson),
                      )}
                </b>
              </div>
              {lessonConflicts.length > 0 && (
                <section className="lesson-conflicts" role="alert">
                  <strong>Найдены пересечения: {lessonConflicts.length}</strong>
                  <p>
                    Указанное время уже занято. Откройте профиль ученика или
                    измените дни и время.
                  </p>
                  {lessonConflicts
                    .slice(0, 8)
                    .map(({ candidate, conflicting, source }, index) => (
                      <div
                        className="lesson-conflict-row"
                        key={`${candidate.id}-${conflicting.id}-${index}`}
                      >
                        <span>
                          {shortDate(candidate.date)} · новое занятие{" "}
                          {candidate.start}–{endTime(candidate)} пересекается с{" "}
                          {conflicting.start}–{endTime(conflicting)}
                          {source === "batch" ? " (в этой серии)" : ""}
                        </span>
                        <strong>
                          {conflicting.groupId
                            ? `Группа «${data.groups?.find((group) => group.id === conflicting.groupId)?.name || "Групповое занятие"}»`
                            : data.students.find(
                                (item) => item.id === conflicting.studentId,
                              )?.name || "Ученик"}
                        </strong>
                        <div>
                          {(
                            conflicting.participantIds || [
                              conflicting.studentId,
                            ]
                          ).map((id) => {
                            const person = data.students.find(
                              (item) => item.id === id,
                            );
                            return person ? (
                              <a
                                key={id}
                                href={`/?studentProfile=${encodeURIComponent(id)}`}
                                onClick={(event) => {
                                  if (
                                    event.ctrlKey ||
                                    event.metaKey ||
                                    event.shiftKey ||
                                    event.altKey
                                  )
                                    return;
                                  event.preventDefault();
                                  setModal("");
                                  openStudentProfile(person);
                                }}
                              >
                                Профиль: {person.name} →
                              </a>
                            ) : null;
                          })}
                        </div>
                      </div>
                    ))}
                  {lessonConflicts.length > 8 && (
                    <small>
                      И ещё {lessonConflicts.length - 8} пересечений. Измените
                      расписание и сохраните снова.
                    </small>
                  )}
                </section>
              )}
              <div className="form-actions">
                <button type="submit" className="primary" disabled={saving}>
                  {saving
                    ? "Сохраняем…"
                    : repeat === "once"
                      ? "Сохранить занятие"
                      : "Сохранить еженедельное расписание"}
                </button>
                {lesson.seriesId && (
                  <button
                    type="button"
                    className="secondary danger"
                    onClick={() => setConfirm("series")}
                  >
                    Удалить все запланированные в серии
                  </button>
                )}
                {lesson.weeklyRuleId &&
                  data.weeklyRules?.find(
                    (r) => r.id === lesson.weeklyRuleId && !r.untilDate,
                  ) && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        setWeeklyRuleId(lesson.weeklyRuleId!);
                        setModal("weekly-manager");
                      }}
                    >
                      Изменить или удалить всю серию
                    </button>
                  )}
                {data.lessons.some((l) => l.id === lesson.id) && (
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label="Удалить занятие"
                    onClick={() => setConfirm("lesson")}
                  >
                    <Trash2 size={19} />
                  </button>
                )}
              </div>
            </form>
          )}
          {modal === "share" && student && (
            <div className="share-content">
              <div className="table-student">
                <Avatar s={student} />
                <b>{student.name}</b>
              </div>
              <label>
                Персональная ссылка
                <input
                  readOnly
                  value={
                    typeof window !== "undefined"
                      ? location.origin + "/?student=" + student.token
                      : ""
                  }
                />
              </label>
              <div className="form-actions">
                <button
                  className="primary"
                  onClick={() =>
                    copy(location.origin + "/?student=" + student.token)
                  }
                >
                  <Copy size={17} />
                  Копировать
                </button>
                <a
                  className="secondary"
                  href={"/?student=" + student.token}
                  target="_blank"
                  rel="noreferrer"
                >
                  Посмотреть <ExternalLink size={16} />
                </a>
              </div>
              <p className="fineprint">
                Ссылка открывается без регистрации. Любой, кому вы её
                передадите, увидит страницу этого ученика. Для отзыва доступа
                замените ссылку. Личные заметки и контакты преподавателя не
                публикуются.
              </p>
              <button
                className="text-button"
                disabled={saving}
                onClick={async () => {
                  const s = {
                    ...student,
                    token: crypto.randomUUID() + crypto.randomUUID(),
                  };
                  if (
                    await save({
                      ...data,
                      students: data.students.map((x) =>
                        x.id === s.id ? s : x,
                      ),
                    })
                  ) {
                    setStudent(s);
                    toast.success("Новая ссылка создана, старая отозвана");
                  }
                }}
              >
                <RotateCcw size={15} />
                Заменить ссылку
              </button>
              <FamilyAccess studentId={student.id} />
            </div>
          )}
          {modal === "invoice" && student && (
            <InvoiceDocument
              data={data}
              students={[student]}
              month={month}
              onStudent={(s) => {
                setModal("");
                openStudentProfile(s);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!confirm} onOpenChange={(v) => !v && setConfirm("")}>
        <AlertDialogContent>
          <AlertDialogTitle>
            {confirm === "clear"
              ? "Удалить демо-данные?"
              : confirm === "series"
                ? "Удалить запланированные занятия серии?"
                : "Удалить занятие?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {confirm === "clear"
              ? "Будут удалены все ученики и занятия этого демонстрационного пространства, включая ваши изменения."
              : confirm === "series"
                ? "Все запланированные занятия этой серии исчезнут из расписания без статуса «Отменено». Проведённые занятия и начисления сохранятся."
                : "Занятие исчезнет из расписания и расчётов без статуса «Отменено». Для еженедельного повтора будет пропущена только эта дата."}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Оставить</AlertDialogCancel>
            <AlertDialogAction
              disabled={saving}
              onClick={async () => {
                if (
                  await save(
                    confirm === "clear"
                      ? empty
                      : confirm === "series"
                        ? removeLegacySeries(data, lesson!.seriesId!)
                        : removeLesson(data, lesson!.id),
                  )
                ) {
                  setConfirm("");
                  setModal("");
                }
              }}
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarProvider>
  );
}
