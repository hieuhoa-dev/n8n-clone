import type {ReactFlowInstance} from "@xyflow/react";
import {atom} from "jotai";

/**
 * Atom to store the React Flow instance.
 */
export const editorAtom = atom<ReactFlowInstance | null>(null);
