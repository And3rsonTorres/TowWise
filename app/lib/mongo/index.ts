/**
 * Safe, serverless-friendly MongoDB connection manager.
 * Supports dedicated database connections for User Feedback (FEEDBACK_DB_URI)
 * and Towing Capacities (TOWING_URI), with fast fail-over timeouts and automatic
 * cache reset when a socket drops so the app never locks onto a dead connection.
 */
import mongoose, { Connection } from "mongoose";

const MONGO_OPTS = {
  bufferCommands: false,
  serverSelectionTimeoutMS: 4_000,
  connectTimeoutMS: 4_000,
  socketTimeoutMS: 8_000,
  maxPoolSize: 5,
};

interface Slot<T> {
  conn: T | null;
  promise: Promise<T | null> | null;
}

interface MultiDbCache {
  feedback: Slot<Connection>;
  towing: Slot<typeof mongoose>;
}

declare global {
  // eslint-disable-next-line no-var
  var mongoMultiCache: MultiDbCache | undefined;
}

const cached: MultiDbCache =
  global.mongoMultiCache ??
  (global.mongoMultiCache = {
    feedback: { conn: null, promise: null },
    towing: { conn: null, promise: null },
  });

async function connectSlot<T>(
  slot: Slot<T>,
  label: string,
  isReady: (c: T | null) => boolean,
  connect: () => Promise<T>,
  getEvents: (c: T) => Connection
): Promise<T | null> {
  if (slot.conn && isReady(slot.conn)) return slot.conn;
  // Clear stale resolved cache when a previously live socket has dropped
  if (slot.conn && !isReady(slot.conn)) {
    slot.conn = null;
    slot.promise = null;
  }
  if (!slot.promise) {
    slot.promise = connect()
      .then((conn) => {
        const ev = getEvents(conn);
        const reset = () => {
          slot.conn = null;
          slot.promise = null;
        };
        ev.once("disconnected", reset);
        ev.once("close", reset);
        console.log(`Connected to ${label} MongoDB database`);
        return conn;
      })
      .catch((err) => {
        console.warn(`${label} MongoDB connection failed:`, err.message);
        slot.conn = null;
        slot.promise = null;
        return null;
      });
  }
  slot.conn = await slot.promise;
  return slot.conn;
}

/** Connect to dedicated Feedback MongoDB Database (FEEDBACK_DB_URI or fallback to TOWING_URI). */
export function ConnectFeedbackDB(): Promise<Connection | null> {
  const uri = process.env.FEEDBACK_DB_URI || process.env.TOWING_URI;
  if (!uri) return Promise.resolve(null);
  return connectSlot(
    cached.feedback,
    "Feedback",
    (c) => Boolean(c && c.readyState === 1),
    () => mongoose.createConnection(uri, MONGO_OPTS).asPromise(),
    (c) => c
  );
}

/** Connect to Towing Capacities MongoDB Database (TOWING_URI). */
export function ConnectTowingDB(): Promise<typeof mongoose | null> {
  const uri = process.env.TOWING_URI;
  if (!uri) return Promise.resolve(null);
  return connectSlot(
    cached.towing,
    "Towing Capacities",
    () => mongoose.connection.readyState === 1,
    () => mongoose.connect(uri, MONGO_OPTS),
    (m) => m.connection
  );
}

export default ConnectTowingDB;
