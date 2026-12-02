import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  clearLocalWorkspace,
  countLocalRecords,
  EMPTY_LOCAL_STATE,
  generateLocalId,
  getPreferredMode,
  loadLocalWorkspace,
  LocalAgroState,
  saveLocalWorkspace,
  setPreferredMode,
} from '../services/localStore';
import {
  AreaUnit,
  BuyerType,
  CropCategory,
  CropCycle,
  CurrencyCode,
  Customer,
  CycleStatus,
  DeliveryStatus,
  Expense,
  ExpenseCategory,
  FarmProfile,
  FIELD_LIMITS,
  FieldTask,
  Harvest,
  HarvestDestination,
  HarvestQuality,
  InventoryItem,
  InventoryItemType,
  ISO_DATE_PATTERN,
  PaymentStatus,
  Plot,
  ProductUnit,
  Sale,
  TaskPriority,
  TaskStatus,
  TaskType,
} from '../types';
import { todayIsoDate } from '../utils/formatters';

export type StorageMode = 'none' | 'cloud' | 'local';

interface AgroContextValue {
  authReady: boolean;
  loadingData: boolean;
  isOnline: boolean;
  user: User | null;
  storageMode: StorageMode;
  authError: string | null;
  actionFeedback: string | null;
  clearFeedback: () => void;
  localPendingMigrationCount: number;
  migrating: boolean;
  signInWithGoogle: () => Promise<void>;
  enterLocalOfflineMode: () => void;
  logout: () => Promise<void>;
  migrateLocalToCloud: () => Promise<void>;
  discardLocalPending: () => void;
  farmProfile: FarmProfile | null;
  plots: Plot[];
  cropCycles: CropCycle[];
  harvests: Harvest[];
  inventoryItems: InventoryItem[];
  customers: Customer[];
  sales: Sale[];
  expenses: Expense[];
  tasks: FieldTask[];
  saveFarmProfile: (input: {
    farmName: string;
    location: string;
    currency: CurrencyCode;
    totalArea: number;
    areaUnit: AreaUnit;
  }) => Promise<void>;
  createPlot: (input: {
    name: string;
    area: number;
    areaUnit: AreaUnit;
    soilOrSector: string;
    notes: string;
  }) => Promise<void>;
  updatePlot: (
    id: string,
    input: {
      name: string;
      area: number;
      areaUnit: AreaUnit;
      soilOrSector: string;
      notes: string;
    }
  ) => Promise<void>;
  deletePlot: (id: string) => Promise<void>;
  createCropCycle: (input: {
    plotId: string;
    plotName: string;
    cropName: string;
    category: CropCategory;
    sowingDate: string;
    expectedHarvestDate: string;
    status: CycleStatus;
    notes: string;
  }) => Promise<void>;
  updateCropCycle: (
    id: string,
    input: {
      cropName: string;
      category: CropCategory;
      sowingDate: string;
      expectedHarvestDate: string;
      status: CycleStatus;
      notes: string;
    }
  ) => Promise<void>;
  deleteCropCycle: (id: string) => Promise<void>;
  createHarvest: (input: {
    plotId: string;
    plotName: string;
    cycleId: string;
    cropName: string;
    harvestDate: string;
    quantity: number;
    unit: ProductUnit;
    quality: HarvestQuality;
    destination: HarvestDestination;
    notes: string;
    addToInventory: boolean;
  }) => Promise<void>;
  deleteHarvest: (id: string) => Promise<void>;
  createInventoryItem: (input: {
    itemType: InventoryItemType;
    name: string;
    unit: ProductUnit;
    quantity: number;
    minStock: number;
    unitValue: number;
    notes: string;
  }) => Promise<void>;
  updateInventoryItem: (
    id: string,
    input: {
      itemType: InventoryItemType;
      name: string;
      unit: ProductUnit;
      quantity: number;
      minStock: number;
      unitValue: number;
      notes: string;
    }
  ) => Promise<void>;
  adjustInventoryQuantity: (id: string, delta: number) => Promise<void>;
  deleteInventoryItem: (id: string) => Promise<void>;
  createCustomer: (input: {
    name: string;
    buyerType: BuyerType;
    phone: string;
    zone: string;
    notes: string;
  }) => Promise<void>;
  updateCustomer: (
    id: string,
    input: {
      name: string;
      buyerType: BuyerType;
      phone: string;
      zone: string;
      notes: string;
    }
  ) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  createSale: (input: {
    customerId: string;
    customerName: string;
    inventoryItemId: string;
    productName: string;
    quantity: number;
    unit: ProductUnit;
    unitPrice: number;
    saleDate: string;
    deliveryStatus: DeliveryStatus;
    paymentStatus: PaymentStatus;
    notes: string;
    deductFromInventory: boolean;
  }) => Promise<void>;
  updateSaleStatus: (
    id: string,
    input: { deliveryStatus: DeliveryStatus; paymentStatus: PaymentStatus; notes: string }
  ) => Promise<void>;
  deleteSale: (id: string) => Promise<void>;
  createExpense: (input: {
    concept: string;
    category: ExpenseCategory;
    plotId: string;
    plotName: string;
    amount: number;
    expenseDate: string;
    notes: string;
  }) => Promise<void>;
  updateExpense: (
    id: string,
    input: {
      concept: string;
      category: ExpenseCategory;
      plotId: string;
      plotName: string;
      amount: number;
      expenseDate: string;
      notes: string;
    }
  ) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  createTask: (input: {
    title: string;
    taskType: TaskType;
    plotId: string;
    plotName: string;
    dueDate: string;
    priority: TaskPriority;
    notes: string;
  }) => Promise<void>;
  toggleTaskStatus: (id: string, nextStatus: TaskStatus) => Promise<void>;
  updateTask: (
    id: string,
    input: {
      title: string;
      taskType: TaskType;
      plotId: string;
      plotName: string;
      dueDate: string;
      priority: TaskPriority;
      status: TaskStatus;
      notes: string;
    }
  ) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
}

const AgroContext = createContext<AgroContextValue | null>(null);

function clampStr(val: string, max: number): string {
  return (val || '').trim().slice(0, max);
}

function safeDate(val: string): string {
  const trimmed = (val || '').trim();
  return ISO_DATE_PATTERN.test(trimmed) ? trimmed : todayIsoDate();
}

function safePositiveNumber(val: number, fallback = 0): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.round(num * 1000) / 1000;
}

export const AgroProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isOnline = useOnlineStatus();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [storageMode, setStorageMode] = useState<StorageMode>(() =>
    getPreferredMode() === 'local' ? 'local' : 'none'
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [migrating, setMigrating] = useState(false);

  // Cloud state
  const [cloudLoadingCount, setCloudLoadingCount] = useState(0);
  const [cloudFarmProfile, setCloudFarmProfile] = useState<FarmProfile | null>(null);
  const [cloudPlots, setCloudPlots] = useState<Plot[]>([]);
  const [cloudCycles, setCloudCycles] = useState<CropCycle[]>([]);
  const [cloudHarvests, setCloudHarvests] = useState<Harvest[]>([]);
  const [cloudInventory, setCloudInventory] = useState<InventoryItem[]>([]);
  const [cloudCustomers, setCloudCustomers] = useState<Customer[]>([]);
  const [cloudSales, setCloudSales] = useState<Sale[]>([]);
  const [cloudExpenses, setCloudExpenses] = useState<Expense[]>([]);
  const [cloudTasks, setCloudTasks] = useState<FieldTask[]>([]);

  // Local offline workspace state (starts 100% empty)
  const [localState, setLocalState] = useState<LocalAgroState>(() => loadLocalWorkspace());

  const updateLocalState = useCallback((updater: (prev: LocalAgroState) => LocalAgroState) => {
    setLocalState((prev) => {
      const next = updater(prev);
      saveLocalWorkspace(next);
      return next;
    });
  }, []);

  const showFeedback = useCallback((msg: string) => {
    setActionFeedback(msg);
  }, []);

  const clearFeedback = useCallback(() => {
    setActionFeedback(null);
  }, []);

  useEffect(() => {
    if (!actionFeedback) return;
    const t = window.setTimeout(() => setActionFeedback(null), 4000);
    return () => window.clearTimeout(t);
  }, [actionFeedback]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        setStorageMode('cloud');
      } else {
        setStorageMode(getPreferredMode() === 'local' ? 'local' : 'none');
        setCloudFarmProfile(null);
        setCloudPlots([]);
        setCloudCycles([]);
        setCloudHarvests([]);
        setCloudInventory([]);
        setCloudCustomers([]);
        setCloudSales([]);
        setCloudExpenses([]);
        setCloudTasks([]);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Attach Firestore listeners only when authenticated
  useEffect(() => {
    if (!authReady || !user) return;

    const uid = user.uid;
    let pendingInitial = 9;
    const markLoaded = () => {
      if (pendingInitial > 0) {
        pendingInitial -= 1;
        setCloudLoadingCount(pendingInitial);
      }
    };
    setCloudLoadingCount(9);

    const safeSnapshotError = (colPath: string) => (err: unknown) => {
      try {
        handleFirestoreError(err, OperationType.LIST, colPath);
      } catch (wrapped) {
        setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    };

    const unsubFarm = onSnapshot(
      doc(db, 'farms', uid),
      (snap) => {
        if (snap.exists()) {
          setCloudFarmProfile({ id: snap.id, ...(snap.data() as Omit<FarmProfile, 'id'>) });
        } else {
          setCloudFarmProfile(null);
        }
        markLoaded();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `farms/${uid}`);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    const unsubPlots = onSnapshot(
      query(collection(db, 'plots'), where('ownerId', '==', uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Plot, 'id'>) }))
          .sort((a, b) => a.name.localeCompare(b.name, 'es'));
        setCloudPlots(items);
        markLoaded();
      },
      safeSnapshotError('plots')
    );

    const unsubCycles = onSnapshot(
      query(collection(db, 'cropCycles'), where('ownerId', '==', uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<CropCycle, 'id'>) }))
          .sort((a, b) => b.sowingDate.localeCompare(a.sowingDate));
        setCloudCycles(items);
        markLoaded();
      },
      safeSnapshotError('cropCycles')
    );

    const unsubHarvests = onSnapshot(
      query(collection(db, 'harvests'), where('ownerId', '==', uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Harvest, 'id'>) }))
          .sort((a, b) => b.harvestDate.localeCompare(a.harvestDate));
        setCloudHarvests(items);
        markLoaded();
      },
      safeSnapshotError('harvests')
    );

    const unsubInventory = onSnapshot(
      query(collection(db, 'inventoryItems'), where('ownerId', '==', uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<InventoryItem, 'id'>) }))
          .sort((a, b) => a.name.localeCompare(b.name, 'es'));
        setCloudInventory(items);
        markLoaded();
      },
      safeSnapshotError('inventoryItems')
    );

    const unsubCustomers = onSnapshot(
      query(collection(db, 'customers'), where('ownerId', '==', uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Customer, 'id'>) }))
          .sort((a, b) => a.name.localeCompare(b.name, 'es'));
        setCloudCustomers(items);
        markLoaded();
      },
      safeSnapshotError('customers')
    );

    const unsubSales = onSnapshot(
      query(collection(db, 'sales'), where('ownerId', '==', uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Sale, 'id'>) }))
          .sort((a, b) => b.saleDate.localeCompare(a.saleDate));
        setCloudSales(items);
        markLoaded();
      },
      safeSnapshotError('sales')
    );

    const unsubExpenses = onSnapshot(
      query(collection(db, 'expenses'), where('ownerId', '==', uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, 'id'>) }))
          .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));
        setCloudExpenses(items);
        markLoaded();
      },
      safeSnapshotError('expenses')
    );

    const unsubTasks = onSnapshot(
      query(collection(db, 'tasks'), where('ownerId', '==', uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<FieldTask, 'id'>) }))
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
        setCloudTasks(items);
        markLoaded();
      },
      safeSnapshotError('tasks')
    );

    return () => {
      unsubFarm();
      unsubPlots();
      unsubCycles();
      unsubHarvests();
      unsubInventory();
      unsubCustomers();
      unsubSales();
      unsubExpenses();
      unsubTasks();
    };
  }, [authReady, user]);

  if (fatalError) {
    throw fatalError;
  }

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (!navigator.onLine) {
      setAuthError(
        'No tienes conexión a internet en este momento. Entra en modo sin conexión para anotar tus cosechas ahora y sincronizar luego.'
      );
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      setPreferredMode(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Cerraste la ventana de inicio de sesión antes de completar el acceso.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError(
          'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes para este sitio o entra en modo sin internet.'
        );
      } else if (msg.includes('unauthorized-domain')) {
        setAuthError(
          `Este dominio (${window.location.hostname}) aún no está autorizado en Firebase Authentication (Authorized domains). Mientras tanto puedes usar "Entrar sin internet".`
        );
      } else if (msg.includes('network-request-failed')) {
        setAuthError('Sin conexión suficiente para validar con Google. Intenta usar el modo sin conexión.');
      } else {
        setAuthError(`No fue posible iniciar sesión con Google (${msg}).`);
      }
    }
  }, []);

  const enterLocalOfflineMode = useCallback(() => {
    setAuthError(null);
    setPreferredMode('local');
    setStorageMode('local');
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    if (user) {
      await signOut(auth);
    }
    setPreferredMode(null);
    setStorageMode('none');
  }, [user]);

  const localPendingMigrationCount = useMemo(() => {
    if (storageMode !== 'cloud') return 0;
    return countLocalRecords(localState);
  }, [storageMode, localState]);

  const discardLocalPending = useCallback(() => {
    clearLocalWorkspace();
    setLocalState({ ...EMPTY_LOCAL_STATE });
    showFeedback('Registros locales descartados.');
  }, [showFeedback]);

  const migrateLocalToCloud = useCallback(async () => {
    if (!user || countLocalRecords(localState) === 0) return;
    setMigrating(true);
    const uid = user.uid;
    try {
      if (localState.farmProfile && !cloudFarmProfile) {
        const fp = localState.farmProfile;
        await setDoc(doc(db, 'farms', uid), {
          ownerId: uid,
          farmName: clampStr(fp.farmName || 'Mi Finca', FIELD_LIMITS.farmName),
          location: clampStr(fp.location, FIELD_LIMITS.location),
          currency: fp.currency || 'COP',
          totalArea: safePositiveNumber(fp.totalArea, 0),
          areaUnit: fp.areaUnit || 'hectareas',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const plotIdMap = new Map<string, string>();
      for (const p of localState.plots) {
        const ref = await addDoc(collection(db, 'plots'), {
          ownerId: uid,
          name: clampStr(p.name, FIELD_LIMITS.plotName),
          area: Math.max(0.01, safePositiveNumber(p.area, 1)),
          areaUnit: p.areaUnit,
          soilOrSector: clampStr(p.soilOrSector, FIELD_LIMITS.soilOrSector),
          notes: clampStr(p.notes, FIELD_LIMITS.notesLong),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        plotIdMap.set(p.id, ref.id);
      }

      const cycleIdMap = new Map<string, string>();
      for (const c of localState.cropCycles) {
        const mappedPlotId = plotIdMap.get(c.plotId);
        if (!mappedPlotId) continue;
        const ref = await addDoc(collection(db, 'cropCycles'), {
          ownerId: uid,
          plotId: mappedPlotId,
          plotName: clampStr(c.plotName, FIELD_LIMITS.plotName),
          cropName: clampStr(c.cropName, FIELD_LIMITS.cropName),
          category: c.category,
          sowingDate: safeDate(c.sowingDate),
          expectedHarvestDate: safeDate(c.expectedHarvestDate),
          status: c.status,
          notes: clampStr(c.notes, FIELD_LIMITS.notesLong),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        cycleIdMap.set(c.id, ref.id);
      }

      for (const h of localState.harvests) {
        const mappedPlotId = h.plotId ? plotIdMap.get(h.plotId) || '' : '';
        const mappedCycleId = h.cycleId ? cycleIdMap.get(h.cycleId) || '' : '';
        await addDoc(collection(db, 'harvests'), {
          ownerId: uid,
          plotId: mappedPlotId,
          plotName: clampStr(h.plotName || 'General', FIELD_LIMITS.plotName),
          cycleId: mappedCycleId,
          cropName: clampStr(h.cropName, FIELD_LIMITS.cropName),
          harvestDate: safeDate(h.harvestDate),
          quantity: Math.max(0.01, safePositiveNumber(h.quantity, 1)),
          unit: h.unit,
          quality: h.quality,
          destination: h.destination,
          notes: clampStr(h.notes, FIELD_LIMITS.notesLong),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const invIdMap = new Map<string, string>();
      for (const item of localState.inventoryItems) {
        const ref = await addDoc(collection(db, 'inventoryItems'), {
          ownerId: uid,
          itemType: item.itemType,
          name: clampStr(item.name, FIELD_LIMITS.itemName),
          unit: item.unit,
          quantity: safePositiveNumber(item.quantity, 0),
          minStock: safePositiveNumber(item.minStock, 0),
          unitValue: safePositiveNumber(item.unitValue, 0),
          notes: clampStr(item.notes, FIELD_LIMITS.notesShort),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        invIdMap.set(item.id, ref.id);
      }

      const custIdMap = new Map<string, string>();
      for (const cust of localState.customers) {
        const ref = await addDoc(collection(db, 'customers'), {
          ownerId: uid,
          name: clampStr(cust.name, FIELD_LIMITS.customerName),
          buyerType: cust.buyerType,
          phone: clampStr(cust.phone, FIELD_LIMITS.phone),
          zone: clampStr(cust.zone, FIELD_LIMITS.zone),
          notes: clampStr(cust.notes, FIELD_LIMITS.notesShort),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        custIdMap.set(cust.id, ref.id);
      }

      for (const s of localState.sales) {
        const mappedCustId = s.customerId ? custIdMap.get(s.customerId) || '' : '';
        const mappedInvId = s.inventoryItemId ? invIdMap.get(s.inventoryItemId) || '' : '';
        await addDoc(collection(db, 'sales'), {
          ownerId: uid,
          customerId: mappedCustId,
          customerName: clampStr(s.customerName, FIELD_LIMITS.customerName),
          inventoryItemId: mappedInvId,
          productName: clampStr(s.productName, FIELD_LIMITS.itemName),
          quantity: Math.max(0.01, safePositiveNumber(s.quantity, 1)),
          unit: s.unit,
          unitPrice: safePositiveNumber(s.unitPrice, 0),
          totalAmount: safePositiveNumber(s.totalAmount, 0),
          saleDate: safeDate(s.saleDate),
          deliveryStatus: s.deliveryStatus,
          paymentStatus: s.paymentStatus,
          notes: clampStr(s.notes, FIELD_LIMITS.notesShort),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const e of localState.expenses) {
        const mappedPlotId = e.plotId ? plotIdMap.get(e.plotId) || '' : '';
        await addDoc(collection(db, 'expenses'), {
          ownerId: uid,
          concept: clampStr(e.concept, FIELD_LIMITS.concept),
          category: e.category,
          plotId: mappedPlotId,
          plotName: clampStr(e.plotName, FIELD_LIMITS.plotName),
          amount: Math.max(0.01, safePositiveNumber(e.amount, 1)),
          expenseDate: safeDate(e.expenseDate),
          notes: clampStr(e.notes, FIELD_LIMITS.notesShort),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const t of localState.tasks) {
        const mappedPlotId = t.plotId ? plotIdMap.get(t.plotId) || '' : '';
        await addDoc(collection(db, 'tasks'), {
          ownerId: uid,
          title: clampStr(t.title, FIELD_LIMITS.taskTitle),
          taskType: t.taskType,
          plotId: mappedPlotId,
          plotName: clampStr(t.plotName, FIELD_LIMITS.plotName),
          dueDate: safeDate(t.dueDate),
          priority: t.priority,
          status: t.status,
          notes: clampStr(t.notes, FIELD_LIMITS.notesShort),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      clearLocalWorkspace();
      setLocalState({ ...EMPTY_LOCAL_STATE });
      showFeedback('Todos los registros locales se sincronizaron con tu cuenta en la nube.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'migration');
    } finally {
      setMigrating(false);
    }
  }, [user, localState, cloudFarmProfile, showFeedback]);

  // Active data based on storageMode
  const isCloud = storageMode === 'cloud' && !!user;
  const uid = user?.uid || 'local-producer';
  const farmProfile = isCloud ? cloudFarmProfile : localState.farmProfile;
  const plots = isCloud ? cloudPlots : localState.plots;
  const cropCycles = isCloud ? cloudCycles : localState.cropCycles;
  const harvests = isCloud ? cloudHarvests : localState.harvests;
  const inventoryItems = isCloud ? cloudInventory : localState.inventoryItems;
  const customers = isCloud ? cloudCustomers : localState.customers;
  const sales = isCloud ? cloudSales : localState.sales;
  const expenses = isCloud ? cloudExpenses : localState.expenses;
  const tasks = isCloud ? cloudTasks : localState.tasks;
  const loadingData = isCloud ? cloudLoadingCount > 0 : false;

  // --- CRUD Implementations ---
  const saveFarmProfile: AgroContextValue['saveFarmProfile'] = async (input) => {
    const cleanName = clampStr(input.farmName, FIELD_LIMITS.farmName);
    if (!cleanName) return;
    const payload = {
      ownerId: uid,
      farmName: cleanName,
      location: clampStr(input.location, FIELD_LIMITS.location),
      currency: input.currency,
      totalArea: safePositiveNumber(input.totalArea, 0),
      areaUnit: input.areaUnit,
    };

    if (isCloud) {
      const ref = doc(db, 'farms', uid);
      try {
        if (cloudFarmProfile) {
          await updateDoc(ref, {
            farmName: payload.farmName,
            location: payload.location,
            currency: payload.currency,
            totalArea: payload.totalArea,
            areaUnit: payload.areaUnit,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `farms/${uid}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        farmProfile: { id: uid, ...payload },
      }));
    }
    showFeedback('Datos de la finca guardados.');
  };

  const createPlot: AgroContextValue['createPlot'] = async (input) => {
    const cleanName = clampStr(input.name, FIELD_LIMITS.plotName);
    if (!cleanName) return;
    const payload = {
      ownerId: uid,
      name: cleanName,
      area: Math.max(0.01, safePositiveNumber(input.area, 1)),
      areaUnit: input.areaUnit,
      soilOrSector: clampStr(input.soilOrSector, FIELD_LIMITS.soilOrSector),
      notes: clampStr(input.notes, FIELD_LIMITS.notesLong),
    };
    if (isCloud) {
      try {
        await addDoc(collection(db, 'plots'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'plots');
      }
    } else {
      const id = generateLocalId('plot');
      updateLocalState((prev) => ({
        ...prev,
        plots: [...prev.plots, { id, ...payload }].sort((a, b) => a.name.localeCompare(b.name, 'es')),
      }));
    }
    showFeedback(`Lote "${cleanName}" registrado.`);
  };

  const updatePlot: AgroContextValue['updatePlot'] = async (id, input) => {
    const cleanName = clampStr(input.name, FIELD_LIMITS.plotName);
    if (!cleanName) return;
    const updates = {
      name: cleanName,
      area: Math.max(0.01, safePositiveNumber(input.area, 1)),
      areaUnit: input.areaUnit,
      soilOrSector: clampStr(input.soilOrSector, FIELD_LIMITS.soilOrSector),
      notes: clampStr(input.notes, FIELD_LIMITS.notesLong),
    };
    if (isCloud) {
      try {
        await updateDoc(doc(db, 'plots', id), { ...updates, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `plots/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        plots: prev.plots.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      }));
    }
    showFeedback('Lote actualizado.');
  };

  const deletePlot: AgroContextValue['deletePlot'] = async (id) => {
    if (isCloud) {
      try {
        await deleteDoc(doc(db, 'plots', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `plots/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        plots: prev.plots.filter((p) => p.id !== id),
      }));
    }
    showFeedback('Lote eliminado.');
  };

  const createCropCycle: AgroContextValue['createCropCycle'] = async (input) => {
    const cleanCrop = clampStr(input.cropName, FIELD_LIMITS.cropName);
    if (!cleanCrop || !input.plotId) return;
    const payload = {
      ownerId: uid,
      plotId: input.plotId,
      plotName: clampStr(input.plotName, FIELD_LIMITS.plotName),
      cropName: cleanCrop,
      category: input.category,
      sowingDate: safeDate(input.sowingDate),
      expectedHarvestDate: safeDate(input.expectedHarvestDate),
      status: input.status,
      notes: clampStr(input.notes, FIELD_LIMITS.notesLong),
    };
    if (isCloud) {
      try {
        await addDoc(collection(db, 'cropCycles'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'cropCycles');
      }
    } else {
      const id = generateLocalId('cycle');
      updateLocalState((prev) => ({
        ...prev,
        cropCycles: [{ id, ...payload }, ...prev.cropCycles].sort((a, b) =>
          b.sowingDate.localeCompare(a.sowingDate)
        ),
      }));
    }
    showFeedback(`Siembra de "${cleanCrop}" registrada.`);
  };

  const updateCropCycle: AgroContextValue['updateCropCycle'] = async (id, input) => {
    const cleanCrop = clampStr(input.cropName, FIELD_LIMITS.cropName);
    if (!cleanCrop) return;
    const updates = {
      cropName: cleanCrop,
      category: input.category,
      sowingDate: safeDate(input.sowingDate),
      expectedHarvestDate: safeDate(input.expectedHarvestDate),
      status: input.status,
      notes: clampStr(input.notes, FIELD_LIMITS.notesLong),
    };
    if (isCloud) {
      try {
        await updateDoc(doc(db, 'cropCycles', id), { ...updates, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `cropCycles/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        cropCycles: prev.cropCycles.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      }));
    }
    showFeedback('Siembra actualizada.');
  };

  const deleteCropCycle: AgroContextValue['deleteCropCycle'] = async (id) => {
    if (isCloud) {
      try {
        await deleteDoc(doc(db, 'cropCycles', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cropCycles/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        cropCycles: prev.cropCycles.filter((c) => c.id !== id),
      }));
    }
    showFeedback('Siembra eliminada.');
  };

  const createInventoryItem: AgroContextValue['createInventoryItem'] = async (input) => {
    const cleanName = clampStr(input.name, FIELD_LIMITS.itemName);
    if (!cleanName) return;
    const payload = {
      ownerId: uid,
      itemType: input.itemType,
      name: cleanName,
      unit: input.unit,
      quantity: safePositiveNumber(input.quantity, 0),
      minStock: safePositiveNumber(input.minStock, 0),
      unitValue: safePositiveNumber(input.unitValue, 0),
      notes: clampStr(input.notes, FIELD_LIMITS.notesShort),
    };
    if (isCloud) {
      try {
        await addDoc(collection(db, 'inventoryItems'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'inventoryItems');
      }
    } else {
      const id = generateLocalId('inv');
      updateLocalState((prev) => ({
        ...prev,
        inventoryItems: [...prev.inventoryItems, { id, ...payload }].sort((a, b) =>
          a.name.localeCompare(b.name, 'es')
        ),
      }));
    }
    showFeedback(`"${cleanName}" agregado a bodega.`);
  };

  const updateInventoryItem: AgroContextValue['updateInventoryItem'] = async (id, input) => {
    const cleanName = clampStr(input.name, FIELD_LIMITS.itemName);
    if (!cleanName) return;
    const updates = {
      itemType: input.itemType,
      name: cleanName,
      unit: input.unit,
      quantity: safePositiveNumber(input.quantity, 0),
      minStock: safePositiveNumber(input.minStock, 0),
      unitValue: safePositiveNumber(input.unitValue, 0),
      notes: clampStr(input.notes, FIELD_LIMITS.notesShort),
    };
    if (isCloud) {
      try {
        await updateDoc(doc(db, 'inventoryItems', id), { ...updates, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `inventoryItems/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        inventoryItems: prev.inventoryItems.map((i) => (i.id === id ? { ...i, ...updates } : i)),
      }));
    }
    showFeedback('Existencia actualizada.');
  };

  const adjustInventoryQuantity: AgroContextValue['adjustInventoryQuantity'] = async (id, delta) => {
    const target = inventoryItems.find((i) => i.id === id);
    if (!target) return;
    const nextQty = Math.max(0, safePositiveNumber(target.quantity + delta, 0));
    if (isCloud) {
      try {
        await updateDoc(doc(db, 'inventoryItems', id), {
          quantity: nextQty,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `inventoryItems/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        inventoryItems: prev.inventoryItems.map((i) =>
          i.id === id ? { ...i, quantity: nextQty } : i
        ),
      }));
    }
  };

  const deleteInventoryItem: AgroContextValue['deleteInventoryItem'] = async (id) => {
    if (isCloud) {
      try {
        await deleteDoc(doc(db, 'inventoryItems', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `inventoryItems/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        inventoryItems: prev.inventoryItems.filter((i) => i.id !== id),
      }));
    }
    showFeedback('Registro de bodega eliminado.');
  };

  const createHarvest: AgroContextValue['createHarvest'] = async (input) => {
    const cleanCrop = clampStr(input.cropName, FIELD_LIMITS.cropName);
    if (!cleanCrop) return;
    const qty = Math.max(0.01, safePositiveNumber(input.quantity, 1));
    const payload = {
      ownerId: uid,
      plotId: input.plotId || '',
      plotName: clampStr(input.plotName || 'Sin lote asignado', FIELD_LIMITS.plotName),
      cycleId: input.cycleId || '',
      cropName: cleanCrop,
      harvestDate: safeDate(input.harvestDate),
      quantity: qty,
      unit: input.unit,
      quality: input.quality,
      destination: input.destination,
      notes: clampStr(input.notes, FIELD_LIMITS.notesLong),
    };

    if (isCloud) {
      try {
        await addDoc(collection(db, 'harvests'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'harvests');
      }
    } else {
      const id = generateLocalId('harv');
      updateLocalState((prev) => ({
        ...prev,
        harvests: [{ id, ...payload }, ...prev.harvests].sort((a, b) =>
          b.harvestDate.localeCompare(a.harvestDate)
        ),
      }));
    }

    if (input.addToInventory && input.destination === 'bodega') {
      const existingMatch = inventoryItems.find(
        (item) =>
          item.itemType === 'producto_cosechado' &&
          item.name.toLowerCase() === cleanCrop.toLowerCase() &&
          item.unit === input.unit
      );
      if (existingMatch) {
        await adjustInventoryQuantity(existingMatch.id, qty);
      } else {
        await createInventoryItem({
          itemType: 'producto_cosechado',
          name: cleanCrop,
          unit: input.unit,
          quantity: qty,
          minStock: 0,
          unitValue: 0,
          notes: `Ingreso desde cosecha (${payload.plotName})`,
        });
      }
    }

    showFeedback(`Cosecha de ${qty} ${input.unit} de "${cleanCrop}" anotada.`);
  };

  const deleteHarvest: AgroContextValue['deleteHarvest'] = async (id) => {
    if (isCloud) {
      try {
        await deleteDoc(doc(db, 'harvests', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `harvests/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        harvests: prev.harvests.filter((h) => h.id !== id),
      }));
    }
    showFeedback('Registro de cosecha eliminado.');
  };

  const createCustomer: AgroContextValue['createCustomer'] = async (input) => {
    const cleanName = clampStr(input.name, FIELD_LIMITS.customerName);
    if (!cleanName) return;
    const payload = {
      ownerId: uid,
      name: cleanName,
      buyerType: input.buyerType,
      phone: clampStr(input.phone, FIELD_LIMITS.phone),
      zone: clampStr(input.zone, FIELD_LIMITS.zone),
      notes: clampStr(input.notes, FIELD_LIMITS.notesShort),
    };
    if (isCloud) {
      try {
        await addDoc(collection(db, 'customers'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'customers');
      }
    } else {
      const id = generateLocalId('cust');
      updateLocalState((prev) => ({
        ...prev,
        customers: [...prev.customers, { id, ...payload }].sort((a, b) =>
          a.name.localeCompare(b.name, 'es')
        ),
      }));
    }
    showFeedback(`Cliente "${cleanName}" guardado.`);
  };

  const updateCustomer: AgroContextValue['updateCustomer'] = async (id, input) => {
    const cleanName = clampStr(input.name, FIELD_LIMITS.customerName);
    if (!cleanName) return;
    const updates = {
      name: cleanName,
      buyerType: input.buyerType,
      phone: clampStr(input.phone, FIELD_LIMITS.phone),
      zone: clampStr(input.zone, FIELD_LIMITS.zone),
      notes: clampStr(input.notes, FIELD_LIMITS.notesShort),
    };
    if (isCloud) {
      try {
        await updateDoc(doc(db, 'customers', id), { ...updates, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `customers/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      }));
    }
    showFeedback('Cliente actualizado.');
  };

  const deleteCustomer: AgroContextValue['deleteCustomer'] = async (id) => {
    if (isCloud) {
      try {
        await deleteDoc(doc(db, 'customers', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `customers/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
      }));
    }
    showFeedback('Cliente eliminado.');
  };

  const createSale: AgroContextValue['createSale'] = async (input) => {
    const cleanCustomer = clampStr(input.customerName, FIELD_LIMITS.customerName);
    const cleanProduct = clampStr(input.productName, FIELD_LIMITS.itemName);
    if (!cleanCustomer || !cleanProduct) return;
    const qty = Math.max(0.01, safePositiveNumber(input.quantity, 1));
    const unitPrice = safePositiveNumber(input.unitPrice, 0);
    const totalAmount = safePositiveNumber(qty * unitPrice, 0);

    const payload = {
      ownerId: uid,
      customerId: input.customerId || '',
      customerName: cleanCustomer,
      inventoryItemId: input.inventoryItemId || '',
      productName: cleanProduct,
      quantity: qty,
      unit: input.unit,
      unitPrice,
      totalAmount,
      saleDate: safeDate(input.saleDate),
      deliveryStatus: input.deliveryStatus,
      paymentStatus: input.paymentStatus,
      notes: clampStr(input.notes, FIELD_LIMITS.notesShort),
    };

    if (isCloud) {
      try {
        await addDoc(collection(db, 'sales'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'sales');
      }
    } else {
      const id = generateLocalId('sale');
      updateLocalState((prev) => ({
        ...prev,
        sales: [{ id, ...payload }, ...prev.sales].sort((a, b) =>
          b.saleDate.localeCompare(a.saleDate)
        ),
      }));
    }

    if (input.deductFromInventory && input.inventoryItemId) {
      await adjustInventoryQuantity(input.inventoryItemId, -qty);
    }

    showFeedback(`Venta de "${cleanProduct}" registrada.`);
  };

  const updateSaleStatus: AgroContextValue['updateSaleStatus'] = async (id, input) => {
    const updates = {
      deliveryStatus: input.deliveryStatus,
      paymentStatus: input.paymentStatus,
      notes: clampStr(input.notes, FIELD_LIMITS.notesShort),
    };
    if (isCloud) {
      try {
        await updateDoc(doc(db, 'sales', id), { ...updates, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `sales/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        sales: prev.sales.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      }));
    }
    showFeedback('Estado de venta actualizado.');
  };

  const deleteSale: AgroContextValue['deleteSale'] = async (id) => {
    if (isCloud) {
      try {
        await deleteDoc(doc(db, 'sales', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `sales/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        sales: prev.sales.filter((s) => s.id !== id),
      }));
    }
    showFeedback('Venta eliminada.');
  };

  const createExpense: AgroContextValue['createExpense'] = async (input) => {
    const cleanConcept = clampStr(input.concept, FIELD_LIMITS.concept);
    if (!cleanConcept) return;
    const payload = {
      ownerId: uid,
      concept: cleanConcept,
      category: input.category,
      plotId: input.plotId || '',
      plotName: clampStr(input.plotName || '', FIELD_LIMITS.plotName),
      amount: Math.max(0.01, safePositiveNumber(input.amount, 1)),
      expenseDate: safeDate(input.expenseDate),
      notes: clampStr(input.notes, FIELD_LIMITS.notesShort),
    };
    if (isCloud) {
      try {
        await addDoc(collection(db, 'expenses'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'expenses');
      }
    } else {
      const id = generateLocalId('exp');
      updateLocalState((prev) => ({
        ...prev,
        expenses: [{ id, ...payload }, ...prev.expenses].sort((a, b) =>
          b.expenseDate.localeCompare(a.expenseDate)
        ),
      }));
    }
    showFeedback(`Gasto "${cleanConcept}" anotado.`);
  };

  const updateExpense: AgroContextValue['updateExpense'] = async (id, input) => {
    const cleanConcept = clampStr(input.concept, FIELD_LIMITS.concept);
    if (!cleanConcept) return;
    const updates = {
      concept: cleanConcept,
      category: input.category,
      plotId: input.plotId || '',
      plotName: clampStr(input.plotName || '', FIELD_LIMITS.plotName),
      amount: Math.max(0.01, safePositiveNumber(input.amount, 1)),
      expenseDate: safeDate(input.expenseDate),
      notes: clampStr(input.notes, FIELD_LIMITS.notesShort),
    };
    if (isCloud) {
      try {
        await updateDoc(doc(db, 'expenses', id), { ...updates, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `expenses/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      }));
    }
    showFeedback('Gasto actualizado.');
  };

  const deleteExpense: AgroContextValue['deleteExpense'] = async (id) => {
    if (isCloud) {
      try {
        await deleteDoc(doc(db, 'expenses', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `expenses/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
    }
    showFeedback('Gasto eliminado.');
  };

  const createTask: AgroContextValue['createTask'] = async (input) => {
    const cleanTitle = clampStr(input.title, FIELD_LIMITS.taskTitle);
    if (!cleanTitle) return;
    const payload = {
      ownerId: uid,
      title: cleanTitle,
      taskType: input.taskType,
      plotId: input.plotId || '',
      plotName: clampStr(input.plotName || '', FIELD_LIMITS.plotName),
      dueDate: safeDate(input.dueDate),
      priority: input.priority,
      status: 'pendiente' as TaskStatus,
      notes: clampStr(input.notes, FIELD_LIMITS.notesShort),
    };
    if (isCloud) {
      try {
        await addDoc(collection(db, 'tasks'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'tasks');
      }
    } else {
      const id = generateLocalId('task');
      updateLocalState((prev) => ({
        ...prev,
        tasks: [...prev.tasks, { id, ...payload }].sort((a, b) =>
          a.dueDate.localeCompare(b.dueDate)
        ),
      }));
    }
    showFeedback(`Labor "${cleanTitle}" programada.`);
  };

  const toggleTaskStatus: AgroContextValue['toggleTaskStatus'] = async (id, nextStatus) => {
    if (isCloud) {
      try {
        await updateDoc(doc(db, 'tasks', id), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `tasks/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status: nextStatus } : t)),
      }));
    }
  };

  const updateTask: AgroContextValue['updateTask'] = async (id, input) => {
    const cleanTitle = clampStr(input.title, FIELD_LIMITS.taskTitle);
    if (!cleanTitle) return;
    const updates = {
      title: cleanTitle,
      taskType: input.taskType,
      plotId: input.plotId || '',
      plotName: clampStr(input.plotName || '', FIELD_LIMITS.plotName),
      dueDate: safeDate(input.dueDate),
      priority: input.priority,
      status: input.status,
      notes: clampStr(input.notes, FIELD_LIMITS.notesShort),
    };
    if (isCloud) {
      try {
        await updateDoc(doc(db, 'tasks', id), { ...updates, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `tasks/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      }));
    }
    showFeedback('Labor actualizada.');
  };

  const deleteTask: AgroContextValue['deleteTask'] = async (id) => {
    if (isCloud) {
      try {
        await deleteDoc(doc(db, 'tasks', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `tasks/${id}`);
      }
    } else {
      updateLocalState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
    }
    showFeedback('Labor eliminada.');
  };

  return (
    <AgroContext.Provider
      value={{
        authReady,
        loadingData,
        isOnline,
        user,
        storageMode,
        authError,
        actionFeedback,
        clearFeedback,
        localPendingMigrationCount,
        migrating,
        signInWithGoogle,
        enterLocalOfflineMode,
        logout,
        migrateLocalToCloud,
        discardLocalPending,
        farmProfile,
        plots,
        cropCycles,
        harvests,
        inventoryItems,
        customers,
        sales,
        expenses,
        tasks,
        saveFarmProfile,
        createPlot,
        updatePlot,
        deletePlot,
        createCropCycle,
        updateCropCycle,
        deleteCropCycle,
        createHarvest,
        deleteHarvest,
        createInventoryItem,
        updateInventoryItem,
        adjustInventoryQuantity,
        deleteInventoryItem,
        createCustomer,
        updateCustomer,
        deleteCustomer,
        createSale,
        updateSaleStatus,
        deleteSale,
        createExpense,
        updateExpense,
        deleteExpense,
        createTask,
        toggleTaskStatus,
        updateTask,
        deleteTask,
      }}
    >
      {children}
    </AgroContext.Provider>
  );
};

export function useAgro(): AgroContextValue {
  const ctx = useContext(AgroContext);
  if (!ctx) {
    throw new Error('useAgro debe usarse dentro de AgroProvider');
  }
  return ctx;
}
