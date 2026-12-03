import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

export interface WorkflowRequest {
  requestId: string;
  action: string;
  status: string;
  createdAt?: string;
  reason?: string;
}

export const startWorkflow = async (action: string) => {
  const requestId = crypto.randomUUID();

  const response = await api.post("/workflows/start", {
    requestId,
    action,
  });

  return response.data;
};

export const getPendingRequests = async () => {
  const response = await api.get("/workflows/pending");

  return response.data;
};

export const sendApproval = async (
  requestId: string,
  approved: boolean,
  reason?: string
) => {
  const response = await api.post("/workflows/approve", {
    requestId,
    approved,
    reason,
  });

  return response.data;
};

export default api;
