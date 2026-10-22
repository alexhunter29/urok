"use client";
import { useState } from "react";
import { BookOpen, Contact, UserRound } from "lucide-react";
import { Data, TeacherProfile } from "@/lib/model";
import DurationInput from "@/components/duration-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
export const defaultProfile: TeacherProfile = {
  name: "Преподаватель",
  practice: "Моя практика",
  subject: "",
  email: "",
  phone: "",
  bio: "",
  rate: 1800,
  mode: "hour",
  minutes: 60,
};
export default function TeacherProfileForm({
  data,
  save,
  saving,
}: {
  data: Data;
  save: (d: Data) => Promise<boolean>;
  saving: boolean;
}) {
  const [draft, setDraft] = useState<TeacherProfile>(
      data.profile || defaultProfile,
    ),
    [reset, setReset] = useState(0);
  const saved = data.profile || defaultProfile,
    dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  function field(key: keyof TeacherProfile, value: string | number) {
    setDraft((p) => ({ ...p, [key]: value }));
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const profile = {
      ...draft,
      name: draft.name.trim(),
      practice: draft.practice.trim(),
      subject: draft.subject.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      bio: draft.bio.trim(),
    };
    if (await save({ ...data, profile })) {
      setDraft(profile);
      toast.success("Настройки сохранены");
    }
  }
  return (
    <form className="teacher-settings-form edit-form" onSubmit={submit}>
      <section
        id="teacher-identity"
        className="panel profile-section settings-section"
        aria-labelledby="identity-title"
      >
        <div className="settings-section-heading">
          <span className="settings-section-icon">
            <UserRound size={20} />
          </span>
          <div>
            <span className="settings-section-kicker">ПРОФИЛЬ</span>
            <h2 id="identity-title">О преподавателе</h2>
            <p>Имя и название вашей практики в кабинете.</p>
          </div>
        </div>
        <div className="profile-preview">
          <span className="avatar c0">
            {draft.name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((n) => n[0])
              .join("") || "П"}
          </span>
          <div>
            <strong>{draft.name || "Ваше имя"}</strong>
            <span>{draft.practice || "Название практики"}</span>
          </div>
        </div>
        <div className="form-row">
          <label>
            Ваше имя
            <input
              required
              maxLength={100}
              value={draft.name}
              onChange={(e) => field("name", e.target.value)}
              autoComplete="name"
            />
          </label>
          <label>
            Название практики
            <input
              required
              maxLength={100}
              value={draft.practice}
              onChange={(e) => field("practice", e.target.value)}
              placeholder="Например, Английский с Анной"
            />
          </label>
        </div>
        <label>
          Предмет или направление
          <input
            maxLength={200}
            value={draft.subject}
            onChange={(e) => field("subject", e.target.value)}
            placeholder="Английский язык"
          />
        </label>
        <label>
          О себе
          <textarea
            maxLength={2000}
            value={draft.bio}
            onChange={(e) => field("bio", e.target.value)}
            placeholder="Специализация, опыт и подход к занятиям"
          />
        </label>
        <p className="settings-privacy-note">
          Эти сведения пока не публикуются на странице ученика.
        </p>
      </section>
      <section
        id="teacher-lessons"
        className="panel profile-section settings-section"
        aria-labelledby="lessons-title"
      >
        <div className="settings-section-heading">
          <span className="settings-section-icon">
            <BookOpen size={20} />
          </span>
          <div>
            <span className="settings-section-kicker">ЗАНЯТИЯ</span>
            <h2 id="lessons-title">Значения по умолчанию</h2>
            <p>Используются при добавлении новых учеников и занятий.</p>
          </div>
        </div>
        <div className="form-row">
          <label>
            {draft.mode === "hour"
              ? "Тариф по умолчанию за час, ₽"
              : "Стоимость занятия по умолчанию, ₽"}
            <input
              required
              type="number"
              min="0"
              max="1000000"
              step="0.01"
              value={draft.rate}
              onChange={(e) => field("rate", Number(e.target.value))}
            />
          </label>
          <label>
            Способ расчёта
            <Select value={draft.mode} onValueChange={(v) => field("mode", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hour">За час (60 минут)</SelectItem>
                <SelectItem value="lesson">За занятие</SelectItem>
              </SelectContent>
            </Select>
          </label>
        </div>
        <DurationInput
          key={reset}
          label="Обычная длительность"
          minutes={draft.minutes}
          onChange={(v) => field("minutes", v)}
        />
        <p className="settings-privacy-note">
          Тариф и предмет подставляются при создании ученика, длительность — при
          создании занятия. Ранее созданные записи не меняются. Время расписания —
          Москва (UTC+3).
        </p>
      </section>
      <section
        id="teacher-contacts"
        className="panel profile-section settings-section"
        aria-labelledby="contacts-title"
      >
        <div className="settings-section-heading">
          <span className="settings-section-icon">
            <Contact size={20} />
          </span>
          <div>
            <span className="settings-section-kicker">КОНТАКТЫ</span>
            <h2 id="contacts-title">Личные контакты</h2>
            <p>Данные для вашего собственного учёта.</p>
          </div>
        </div>
        <div className="form-row">
          <label>
            Email для связи
            <input
              type="email"
              maxLength={200}
              value={draft.email}
              onChange={(e) => field("email", e.target.value)}
              autoComplete="email"
            />
          </label>
          <label>
            Телефон
            <input
              type="tel"
              maxLength={100}
              value={draft.phone}
              onChange={(e) => field("phone", e.target.value)}
              autoComplete="tel"
            />
          </label>
        </div>
        <p className="settings-privacy-note">
          Контакты не видны ученикам. Этот email не меняет аккаунт, через
          который вы входите в сервис.
        </p>
      </section>
      <div className={"profile-savebar" + (dirty ? " has-changes" : "")}>
        <span role="status">
          {saving
            ? "Сохраняем…"
            : dirty
              ? "Есть несохранённые изменения"
              : "Все изменения сохранены"}
        </span>
        <div className="form-actions">
          <button
            className="secondary"
            type="button"
            disabled={!dirty || saving}
            onClick={() => {
              setDraft(saved);
              setReset((x) => x + 1);
            }}
          >
            Отменить
          </button>
          <button className="primary" disabled={!dirty || saving} type="submit">
            Сохранить изменения
          </button>
        </div>
      </div>
    </form>
  );
}
