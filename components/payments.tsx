'use client';

import { DateField, DropdownField } from '@/components/form-pickers';
import {
  type Dispatch,
  type FormEvent,
  type SetStateAction,
  useId,
  useRef,
  useState,
} from 'react';
import {
  type Data,
  type Payment,
  type PaymentDraftErrors,
  dayKey,
  money,
  moscowNow,
  paymentDraftErrors,
  statement,
} from '@/lib/model';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export function BalanceSummary({ data, studentId, month }: { data: Data; studentId: string; month: string }) {
  const balance = statement(data, studentId, month);
  return (
    <div className="balance-summary">
      <div><span>{balance.opening < 0 ? 'Аванс на начало месяца' : 'Долг на начало месяца'}</span><b>{money(Math.abs(balance.opening))}</b></div>
      <div><span>Начислено за занятия</span><b>{money(balance.billed)}</b></div>
      <div><span>Поступило за месяц</span><b>{money(balance.received)}</b></div>
      <div className="balance-result"><span>{balance.credit ? 'Аванс на следующий месяц' : 'К оплате на конец месяца'}</span><b>{money(balance.credit || balance.due)}</b></div>
    </div>
  );
}

type PaymentDialogProps = {
  data: Data;
  draft: Payment | null;
  setDraft: Dispatch<SetStateAction<Payment | null>>;
  save: (next: Data) => Promise<boolean>;
  saving: boolean;
  contextText?: string;
};

export function PaymentDialog({ data, draft, setDraft, save, saving, contextText }: PaymentDialogProps) {
  const [errors, setErrors] = useState<PaymentDraftErrors>({});
  const studentRef = useRef<HTMLButtonElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const id = useId().replaceAll(':', '');
  const studentErrorId = `payment-student-error-${id}`;
  const amountErrorId = `payment-amount-error-${id}`;
  const contextId = `payment-context-${id}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const nextErrors = paymentDraftErrors(data, draft);
    setErrors(nextErrors);
    if (nextErrors.studentId) {
      studentRef.current?.focus();
      return;
    }
    if (nextErrors.amount) {
      amountRef.current?.focus();
      return;
    }
    if (await save({ ...data, payments: [...(data.payments || []).filter((payment) => payment.id !== draft.id), draft] })) setDraft(null);
  }

  const studentDescribedBy = [contextText && contextId, errors.studentId && studentErrorId].filter(Boolean).join(' ') || undefined;

  return (
    <Dialog open={!!draft} onOpenChange={(open) => !open && setDraft(null)}>
      <DialogContent>
        <DialogTitle>{data.payments?.some((payment) => payment.id === draft?.id) ? 'Изменить платёж' : 'Записать платёж'}</DialogTitle>
        <DialogDescription>Укажите фактически полученную сумму. Аванс автоматически покроет будущие начисления за занятия и оплачиваемые неявки.</DialogDescription>
        {draft && (
          <form className="edit-form" noValidate onSubmit={submit}>
            {contextText && <p className="payment-context-note" id={contextId}>{contextText}</p>}
            <label htmlFor={`payment-student-${id}`}>
              Ученик
              <DropdownField
                id={`payment-student-${id}`}
                triggerRef={studentRef}
                value={draft.studentId}
                placeholder="Выберите ученика"
                aria-invalid={!!errors.studentId}
                aria-describedby={studentDescribedBy}
                onChange={(event) => {
                  setDraft({ ...draft, studentId: event.target.value });
                  setErrors((current) => ({ ...current, studentId: undefined }));
                }}
                options={data.students.map((student) => ({ value: student.id, label: student.name }))}
              />
              {errors.studentId && <span className="field-error" id={studentErrorId} role="alert">{errors.studentId}</span>}
            </label>
            <div className="form-row">
              <label>
                Дата поступления
                <DateField required max={dayKey(moscowNow())} value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} />
              </label>
              <label htmlFor={`payment-amount-${id}`}>
                Сумма, ₽
                <input
                  ref={amountRef}
                  id={`payment-amount-${id}`}
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="12000000"
                  step="0.01"
                  value={draft.amount || ''}
                  aria-invalid={!!errors.amount || undefined}
                  aria-describedby={errors.amount ? amountErrorId : undefined}
                  onChange={(event) => {
                    setDraft({ ...draft, amount: Number(event.target.value) });
                    setErrors((current) => ({ ...current, amount: undefined }));
                  }}
                />
                {errors.amount && <span className="field-error" id={amountErrorId} role="alert">{errors.amount}</span>}
              </label>
            </div>
            <label>
              Комментарий
              <input maxLength={2000} value={draft.note} placeholder="Например, аванс за четыре занятия" onChange={(event) => setDraft({ ...draft, note: event.target.value })} />
            </label>
            <button className="primary" disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить платёж'}</button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function Payments({ data, month, save, saving }: { data: Data; month: string; save: (next: Data) => Promise<boolean>; saving: boolean }) {
  const [draft, setDraft] = useState<Payment | null>(null);
  const [draftContext, setDraftContext] = useState<string>();
  const [remove, setRemove] = useState<Payment | null>(null);
  const [filter, setFilter] = useState('all');
  const rows = (data.payments || []).filter((payment) => payment.date.startsWith(month) && (filter === 'all' || payment.studentId === filter)).sort((left, right) => right.date.localeCompare(left.date));

  function createPayment() {
    const selectedStudent = filter === 'all' ? undefined : data.students.find((student) => student.id === filter);
    setDraftContext(selectedStudent ? `Получатель выбран из фильтра: ${selectedStudent.name}. При необходимости его можно изменить.` : undefined);
    setDraft({ id: crypto.randomUUID(), studentId: selectedStudent?.id || '', date: dayKey(moscowNow()), amount: 0, note: '' });
  }

  return (
    <section className="panel payments-panel">
      <div className="section-bar">
        <div><h2>История платежей</h2><p className="muted">Предоплата, частичная и полная оплата · {month}</p></div>
        <button className="primary" disabled={!data.students.length || saving} onClick={createPayment}>+ Записать платёж</button>
      </div>
      <label className="payment-filter">
        Ученик
        <DropdownField value={filter} onChange={(event) => setFilter(event.target.value)} options={[{ value: 'all', label: 'Все ученики' }, ...data.students.map((student) => ({ value: student.id, label: student.name }))]} />
      </label>
      <div className="payment-rows">
        {rows.map((payment) => (
          <div className="payment-row" key={payment.id}>
            <div>
              <b>{data.students.find((student) => student.id === payment.studentId)?.name}</b>
              <small>{new Date(payment.date + 'T12:00').toLocaleDateString('ru-RU')}</small>
              {payment.note && <p>{payment.note}</p>}
            </div>
            <strong className="settled">+{money(payment.amount)}</strong>
            <div className="payment-actions">
              {data.packages?.some((lessonPackage) => lessonPackage.paymentId === payment.id) ? <span className="fineprint">Оплата пакета</span> : <>
                <button className="text-button" disabled={saving} onClick={() => { setDraftContext(undefined); setDraft({ ...payment }); }}>Изменить</button>
                <button className="text-button danger" disabled={saving} onClick={() => setRemove(payment)}>Удалить</button>
              </>}
            </div>
          </div>
        ))}
        {!rows.length && <p className="empty-message">За выбранный месяц платежей нет. Запишите полученную сумму — она будет учтена в балансе ученика.</p>}
      </div>
      <p className="fineprint">Это учёт полученных денег. Сервис не списывает деньги и не отправляет платёжные запросы.</p>

      <PaymentDialog key={draft?.id || 'closed'} data={data} draft={draft} setDraft={setDraft} save={save} saving={saving} contextText={draftContext} />

      <AlertDialog open={!!remove} onOpenChange={(open) => !open && setRemove(null)}>
        <AlertDialogContent>
          <AlertDialogTitle>Удалить запись платежа?</AlertDialogTitle>
          <AlertDialogDescription>Баланс ученика изменится на {money(remove?.amount || 0)}. Это удалит только запись в сервисе, деньги не возвращаются.</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Оставить</AlertDialogCancel>
            <AlertDialogAction disabled={saving} onClick={async () => { if (remove && await save({ ...data, payments: (data.payments || []).filter((payment) => payment.id !== remove.id) })) setRemove(null); }}>Удалить запись</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
