import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import { MasterCodeCounters } from "@/types/models";
import { doc, runTransaction } from "firebase/firestore";

type CounterEntity =
  | "client"
  | "location"
  | "plant"
  | "unit"
  | "maintenance"
  | "order";

const COUNTER_MAP: Record<
  CounterEntity,
  { field: keyof MasterCodeCounters; prefix: string }
> = {
  client: { field: "lastClientSeq", prefix: "CLI" },
  location: { field: "lastLocationSeq", prefix: "LOC" },
  plant: { field: "lastPlantSeq", prefix: "PLANT" },
  unit: { field: "lastUnitSeq", prefix: "UNIT" },
  maintenance: { field: "lastMaintenanceSeq", prefix: "MAINT" },
  order: { field: "lastOrderSeq", prefix: "ORD" },
};

const DEFAULT_COUNTERS: MasterCodeCounters = {
  lastClientSeq: 0,
  lastLocationSeq: 0,
  lastPlantSeq: 0,
  lastUnitSeq: 0,
  lastMaintenanceSeq: 0,
  lastOrderSeq: 0,
};

export async function getNextSequentialCode(
  entity: CounterEntity,
): Promise<string> {
  const { field, prefix } = COUNTER_MAP[entity];
  const ref = doc(db, COLLECTIONS.COUNTERS, "masterCodes");

  const nextSeq = await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const current: MasterCodeCounters = snap.exists()
      ? { ...DEFAULT_COUNTERS, ...(snap.data() as Partial<MasterCodeCounters>) }
      : { ...DEFAULT_COUNTERS };

    const updatedValue = (current[field] ?? 0) + 1;
    tx.set(ref, { ...current, [field]: updatedValue }, { merge: true });
    return updatedValue;
  });

  return `${prefix}${String(nextSeq).padStart(3, "0")}`;
}
