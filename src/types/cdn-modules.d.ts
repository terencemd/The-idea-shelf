declare module 'firebase/app' {
  export interface FirebaseApp {
    name: string;
    options: Record<string, unknown>;
  }
  export function initializeApp(config: Record<string, unknown>, name?: string): FirebaseApp;
  export function getApps(): FirebaseApp[];
  export function getApp(name?: string): FirebaseApp;
}

declare module 'firebase/auth' {
  import type { FirebaseApp } from 'firebase/app';

  export interface UserInfo {
    providerId: string;
    email: string | null;
    displayName?: string | null;
    photoURL?: string | null;
    uid?: string;
  }

  export interface User {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    emailVerified: boolean;
    isAnonymous: boolean;
    tenantId: string | null;
    providerData: UserInfo[];
    getIdToken(forceRefresh?: boolean): Promise<string>;
  }

  export interface Auth {
    currentUser: User | null;
    app: FirebaseApp;
  }

  export interface UserCredential {
    user: User;
  }

  export class GoogleAuthProvider {
    setCustomParameters(params: Record<string, string>): GoogleAuthProvider;
  }

  export function getAuth(app?: FirebaseApp): Auth;
  export function signInWithPopup(auth: Auth, provider: GoogleAuthProvider): Promise<UserCredential>;
  export function signOut(auth: Auth): Promise<void>;
  export function onAuthStateChanged(
    auth: Auth,
    nextOrObserver: (user: User | null) => void,
    error?: (err: Error) => void
  ): () => void;
}

declare module 'firebase/firestore' {
  import type { FirebaseApp } from 'firebase/app';

  export type Firestore = { readonly type: 'firestore' };
  export type DocumentData = Record<string, any>;
  export type DocumentReference<T = DocumentData> = { id: string; path: string; readonly __type?: T };
  export type CollectionReference<T = DocumentData> = { id: string; path: string; readonly __type?: T };
  export type Query<T = DocumentData> = { readonly __query?: T };
  export type QueryConstraint = { readonly type: string };
  export type Unsubscribe = () => void;

  export interface DocumentSnapshot<T = DocumentData> {
    id: string;
    ref: DocumentReference<T>;
    exists(): boolean;
    data(): T | undefined;
  }

  export interface QueryDocumentSnapshot<T = DocumentData> extends DocumentSnapshot<T> {
    data(): T;
  }

  export interface QuerySnapshot<T = DocumentData> {
    empty: boolean;
    size: number;
    docs: QueryDocumentSnapshot<T>[];
    forEach(callback: (doc: QueryDocumentSnapshot<T>) => void): void;
  }

  export interface Transaction {
    get<T = DocumentData>(docRef: DocumentReference<T>): Promise<DocumentSnapshot<T>>;
    set<T = DocumentData>(docRef: DocumentReference<T>, data: T, options?: { merge?: boolean }): Transaction;
    update(docRef: DocumentReference<any>, data: Record<string, any>): Transaction;
    delete(docRef: DocumentReference<any>): Transaction;
  }

  export interface WriteBatch {
    set<T = DocumentData>(docRef: DocumentReference<T>, data: T, options?: { merge?: boolean }): WriteBatch;
    update(docRef: DocumentReference<any>, data: Record<string, any>): WriteBatch;
    delete(docRef: DocumentReference<any>): WriteBatch;
    commit(): Promise<void>;
  }

  export function getFirestore(app?: FirebaseApp, databaseId?: string): Firestore;
  export function doc(parent: Firestore | CollectionReference<any>, path: string, ...pathSegments: string[]): DocumentReference<any>;
  export function collection(parent: Firestore | DocumentReference<any>, path: string, ...pathSegments: string[]): CollectionReference<any>;
  export function getDoc<T = DocumentData>(ref: DocumentReference<T>): Promise<DocumentSnapshot<T>>;
  export function getDocFromServer<T = DocumentData>(ref: DocumentReference<T>): Promise<DocumentSnapshot<T>>;
  export function setDoc<T = DocumentData>(ref: DocumentReference<T>, data: T, options?: { merge?: boolean }): Promise<void>;
  export function updateDoc(ref: DocumentReference<any>, data: Record<string, any>): Promise<void>;
  export function deleteDoc(ref: DocumentReference<any>): Promise<void>;
  export function addDoc<T = DocumentData>(ref: CollectionReference<T>, data: T): Promise<DocumentReference<T>>;
  export function getDocs<T = DocumentData>(queryRef: Query<T> | CollectionReference<T>): Promise<QuerySnapshot<T>>;
  export function onSnapshot<T = DocumentData>(
    queryRef: Query<T> | CollectionReference<T>,
    onNext: (snapshot: QuerySnapshot<T>) => void,
    onError?: (error: Error) => void
  ): Unsubscribe;
  export function query<T = DocumentData>(ref: Query<T> | CollectionReference<T>, ...constraints: QueryConstraint[]): Query<T>;
  export function where(fieldPath: string, opStr: string, value: unknown): QueryConstraint;
  export function orderBy(fieldPath: string, directionStr?: 'asc' | 'desc'): QueryConstraint;
  export function limit(n: number): QueryConstraint;
  export function increment(n: number): any;
  export function serverTimestamp(): any;
  export function deleteField(): any;
  export function writeBatch(firestore: Firestore): WriteBatch;
  export function runTransaction<T>(firestore: Firestore, updateFunction: (transaction: Transaction) => Promise<T>): Promise<T>;
}

declare module 'pdfjs-dist' {
  export const GlobalWorkerOptions: { workerSrc: string };
  export function getDocument(src: unknown): {
    promise: Promise<{
      numPages: number;
      getPage(pageNumber: number): Promise<any>;
      destroy(): Promise<void>;
    }>;
  };
}

declare module 'docx' {
  export const HeadingLevel: Record<string, any>;
  export const Packer: {
    toBlob(doc: Document): Promise<Blob>;
    toBuffer?(doc: Document): Promise<Uint8Array>;
  };
  export class Document {
    constructor(options: any);
  }
  export class Paragraph {
    constructor(options: any);
  }
  export class TextRun {
    constructor(options: any);
  }
}

declare module 'exceljs' {
  namespace ExcelJS {
    interface Cell {
      value: any;
      font: any;
      fill: any;
      alignment: any;
      border: any;
      numFmt: string;
    }
    interface Row {
      values: any;
      height: number;
      font: any;
      fill: any;
      alignment: any;
      border: any;
      eachCell(callback: (cell: Cell, colNumber: number) => void): void;
      eachCell(options: { includeEmpty?: boolean }, callback: (cell: Cell, colNumber: number) => void): void;
      getCell(indexOrKey: number | string): Cell;
      commit?(): void;
    }
    interface Worksheet {
      name: string;
      columns: any;
      views: any;
      pageSetup: any;
      autoFilter: any;
      rowCount: number;
      getRow(index: number): Row;
      getColumn(indexOrKey: number | string): any;
      getCell(r: number | string, c?: number): Cell;
      addRow(data: any): Row;
      addRows(rows: any[]): Row[];
      mergeCells(...args: any[]): void;
      eachRow(callback: (row: Row, rowNumber: number) => void): void;
      eachRow(options: { includeEmpty?: boolean }, callback: (row: Row, rowNumber: number) => void): void;
    }
    class Workbook {
      creator: string;
      created: Date;
      xlsx: {
        writeBuffer(): Promise<ArrayBuffer>;
        load(data: ArrayBuffer | Uint8Array): Promise<Workbook>;
      };
      csv: {
        read?(stream: any): Promise<any>;
      };
      worksheets: Worksheet[];
      addWorksheet(name: string, options?: any): Worksheet;
      getWorksheet(indexOrName: number | string): Worksheet | undefined;
    }
  }
  export default ExcelJS;
}

declare module 'pdf-lib' {
  export interface PDFFont {
    widthOfTextAtSize(text: string, size: number): number;
    heightAtSize(size: number, options?: { descender?: boolean }): number;
  }
  export const StandardFonts: Record<string, string>;
  export function rgb(red: number, green: number, blue: number): any;
  export function degrees(angle: number): any;
  export class PDFDocument {
    static create(): Promise<PDFDocument>;
    static load(pdf: string | Uint8Array | ArrayBuffer, options?: Record<string, any>): Promise<PDFDocument>;
    embedFont(font: string): Promise<PDFFont>;
    embedPng(png: Uint8Array | ArrayBuffer | string): Promise<any>;
    embedJpg(jpg: Uint8Array | ArrayBuffer | string): Promise<any>;
    addPage(size?: [number, number]): any;
    getPages(): any[];
    getPage(index: number): any;
    getPageCount(): number;
    getPageIndices(): number[];
    copyPages(srcDoc: PDFDocument, indices: number[]): Promise<any[]>;
    setTitle(title: string): void;
    setAuthor(author: string): void;
    save(options?: Record<string, any>): Promise<Uint8Array>;
  }
}
