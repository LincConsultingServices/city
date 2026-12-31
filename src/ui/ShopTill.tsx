// The Shop's till. Window shopping was all it offered; now it sells, and takes
// cash or the Meridian debit card.
//
// Paying by card is where the bank meets the rest of the city: the price comes
// out of your account (with your PIN), the item and the payment land together
// or not at all, and the line shows up in your passbook as a card payment.
import { useCallback, useEffect, useId, useState } from "react";
import { Glyph, type GlyphName } from "./Glyph";
import { Modal, ModalHeader } from "./Modal";
import { audio } from "@/framework/audio/audioManager";
import { api, ApiError } from "@/framework/api";
import type { ShopItemView } from "@/framework/api";
import { useEconomyStore } from "@/framework/economy/economyStore";
import {
  cardBlocked,
  loadBank,
  pinRefusal,
  usableCard,
  useBankStore,
} from "@/framework/bank/bankStore";
import { WorkButton, WorkingLine } from "@/ui/Working";

const primary =
  "rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-50";
const secondary =
  "rounded-full border border-line/70 px-4 py-2 text-sm text-muted hover:border-gold/60 hover:text-text";

const CATEGORY: Record<string, string> = {
  SKIN: "Outfit",
  HAT: "Hat",
  BACKGROUND: "Backdrop",
  PET: "Companion",
};

const PICTURE: Record<string, { icon: GlyphName; colour: string }> = {
  SKIN: { icon: "shirt", colour: "bg-[#f5dcc0]" },
  HAT: { icon: "hat", colour: "bg-[#cfe0f5]" },
  BACKGROUND: { icon: "picture", colour: "bg-[#d6ead9]" },
  PET: { icon: "paw", colour: "bg-[#ecdcf0]" },
};

export function ShopTill({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const cash = useEconomyStore((s) => s.coinBalance);
  const [items, setItems] = useState<ShopItemView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buying, setBuying] = useState<ShopItemView | null>(null);

  const load = useCallback(() => {
    api
      .shopItems()
      .then((r) => setItems(r.items))
      .catch(() => setError("The till won't open just now. Try again in a moment."));
  }, []);
  useEffect(() => {
    load();
    // The bank too, so the till knows whether you can pay by card.
    loadBank().catch(() => undefined);
  }, [load]);

  if (buying) {
    return (
      <Checkout
        item={buying}
        onDone={() => {
          setBuying(null);
          load();
        }}
      />
    );
  }

  return (
    <Modal onClose={onClose} width="lg" labelledBy={titleId}>
      <ModalHeader
        id={titleId}
        icon="bag"
        title="The Shop"
        hint="Pay with cash, or with your Meridian debit card."
        onClose={onClose}
        closeLabel="Leave the shop"
      />
      {cash !== null && (
        <p className="text-right text-sm font-medium text-muted">
          Cash in your pocket: <span className="tabular-nums text-gold">${cash}</span>
        </p>
      )}
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      {items === null && !error && <WorkingLine className="mt-4">Opening the till…</WorkingLine>}
      {items && (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((it) => (
            <li
              key={it.id}
              className="flex flex-col items-center gap-2 rounded-2xl border border-line/70 bg-surface p-3 text-center"
            >
              <div
                className={`grid h-20 w-full place-items-center rounded-xl text-[#1f2c44]/70 ${
                  PICTURE[it.category]?.colour ?? "bg-surface-2"
                } ${it.locked && !it.owned ? "opacity-50" : ""}`}
              >
                <Glyph name={PICTURE[it.category]?.icon ?? "bag"} className="h-9 w-9" />
              </div>
              <div className="w-full min-w-0 flex-1">
                <p className="truncate font-semibold text-text" title={it.name}>
                  {it.name}
                </p>
                <p className="text-xs text-muted">{CATEGORY[it.category] ?? it.category}</p>
              </div>
              {it.owned ? (
                <span className="py-2 text-sm font-medium text-success">Yours</span>
              ) : it.locked ? (
                <span
                  className="flex items-center gap-1.5 py-2 text-xs text-muted"
                  title="Earn the badge that unlocks it"
                >
                  <Glyph name="lock" className="h-3.5 w-3.5" /> Earn its badge first
                </span>
              ) : (
                <button
                  className={primary}
                  onClick={() => setBuying(it)}
                  aria-label={`Buy ${it.name}, ${it.priceCoins === 0 ? "free" : `$${it.priceCoins}`}`}
                >
                  {it.priceCoins === 0 ? "Free" : `Buy · $${it.priceCoins}`}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex justify-end">
        <button autoFocus className={secondary} onClick={onClose}>
          Leave the shop
        </button>
      </div>
    </Modal>
  );
}

function Checkout({ item, onDone }: { item: ShopItemView; onDone: () => void }) {
  const cash = useEconomyStore((s) => s.coinBalance) ?? 0;
  const account = useBankStore((s) => s.account);
  const [method, setMethod] = useState<"cash" | "card" | null>(
    item.priceCoins === 0 ? "cash" : null,
  );
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [paid, setPaid] = useState<string | null>(null);

  const card = usableCard(account);
  const canCard = card !== null;
  const blocked = cardBlocked(account);
  const bank = account?.balance ?? 0;

  const pay = async () => {
    if (!method) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await api.shopPurchase(item.id, method, method === "card" ? pin : undefined);
      useEconomyStore.getState().applyCoinBalance(res.newBalance);
      if (typeof res.bankBalance === "number")
        useEconomyStore.getState().applyBankBalance(res.bankBalance);
      await loadBank().catch(() => undefined);
      audio.play("ui_confirm");
      setPaid(
        res.alreadyOwned
          ? "You already own this one. Nothing was charged."
          : res.paidBy === "card"
            ? `Paid $${item.priceCoins} by card. It's in your passbook as a card payment to The Shop.`
            : `Paid $${item.priceCoins} in cash.`,
      );
    } catch (e) {
      const r = pinRefusal(e);
      setPin("");
      if (r?.locked)
        setMessage("Too many wrong PINs. Your card is locked for a few minutes, for your safety.");
      else if (r)
        setMessage(`Wrong PIN. ${r.attemptsLeft} ${r.attemptsLeft === 1 ? "try" : "tries"} left.`);
      else if (e instanceof ApiError && e.code === "INSUFFICIENT_FUNDS")
        setMessage("Not enough cash for that.");
      else if (e instanceof ApiError && e.code === "CARD_BLOCKED")
        setMessage("This card has been blocked. Daniel at Meridian Bank has a new one for you.");
      else if (e instanceof ApiError && e.code === "INSUFFICIENT_BALANCE")
        setMessage("Card declined: there isn't enough in your account.");
      else setMessage(e instanceof Error ? e.message : "Something went wrong.");
      audio.play("ui_error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onDone} width="sm">
      <ModalHeader
        icon={PICTURE[item.category]?.icon ?? "bag"}
        title={item.name}
        hint={item.priceCoins === 0 ? "Free" : `$${item.priceCoins}`}
        onClose={onDone}
        closeLabel="Back to the shelves"
      />

      {paid ? (
        <>
          <p className="mt-4 text-sm text-text">{paid}</p>
          <div className="mt-5 flex justify-end">
            <button autoFocus className={primary} onClick={onDone}>
              Done
            </button>
          </div>
        </>
      ) : (
        <>
          {item.priceCoins > 0 && (
            <div className="mt-4 grid gap-2">
              <button
                className={`rounded-xl border p-3 text-left disabled:opacity-60 ${method === "cash" ? "border-gold bg-gold/10" : "border-line/70"}`}
                onClick={() => setMethod("cash")}
                disabled={cash < item.priceCoins}
              >
                <p className="font-semibold text-text">Cash</p>
                <p className="text-xs text-muted">
                  You have ${cash}
                  {cash < item.priceCoins ? ": not enough" : ""}
                </p>
              </button>
              <button
                className={`rounded-xl border p-3 text-left disabled:opacity-60 ${method === "card" ? "border-gold bg-gold/10" : "border-line/70"}`}
                onClick={() => setMethod("card")}
                disabled={!canCard}
              >
                <p className="font-semibold text-text">
                  Debit card {canCard ? `•••• ${card}` : ""}
                </p>
                <p className="text-xs text-muted">
                  {canCard
                    ? `From your account: $${bank}. The money leaves your account straight away.`
                    : blocked
                      ? "Your card is blocked. Daniel at Meridian Bank has a new one for you."
                      : "Open an account at Meridian Bank to get a card."}
                </p>
              </button>
            </div>
          )}
          {method === "card" && (
            <label className="mt-3 block">
              <span className="text-xs uppercase tracking-widest text-muted">
                PIN (cover the keypad)
              </span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="off"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                className="mt-1 w-full rounded-lg border border-line/70 bg-surface-2/70 px-3 py-2 font-mono tracking-[0.5em] text-text outline-none focus:border-gold/70"
              />
            </label>
          )}
          {message && <p className="mt-3 text-sm text-gold">{message}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button className={secondary} onClick={onDone}>
              Back
            </button>
            <WorkButton
              working={
                item.priceCoins === 0
                  ? "Wrapping it up…"
                  : method === "card"
                    ? "Checking your card…"
                    : "Counting your cash…"
              }
              className={primary}
              disabled={busy || !method || (method === "card" && pin.length !== 4)}
              onClick={pay}
            >
              {item.priceCoins === 0 ? "Take it" : `Pay $${item.priceCoins}`}
            </WorkButton>
          </div>
        </>
      )}
    </Modal>
  );
}
