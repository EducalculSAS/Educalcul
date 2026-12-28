export type Ticket = {
  id: number;
  user_id: string;
  user_email: string;
  user_name?: string;
  subject: string;
  message: string;
  status: "Ouvert" | "En cours" | "Répondu" | "Résolu";
  priority: "normal" | "high";
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  is_archived: boolean;
  archived_at?: string;
};

export type TicketReply = {
  id: number;
  ticket_id: number;
  admin_name: string;
  reply_message: string;
  replied_at: string;
};
