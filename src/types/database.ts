export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type RolePreset =
  | 'owner'
  | 'admin'
  | 'case_worker'
  | 'field_worker'
  | 'volunteer_coordinator'
  | 'inventory_manager'
  | 'viewer';

export type MembershipStatus = 'active' | 'suspended';
export type CasePriority = 'low' | 'medium' | 'high' | 'urgent';
export type CaseStatus =
  | 'new'
  | 'assessment'
  | 'active'
  | 'waiting'
  | 'resolved'
  | 'closed';
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled';
export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';
export type HouseholdRelationship =
  | 'head'
  | 'spouse'
  | 'child'
  | 'dependent'
  | 'relative'
  | 'other';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          phone: string | null;
          avatar_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string;
          phone?: string | null;
          avatar_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          phone?: string | null;
          avatar_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          contact_email: string | null;
          contact_phone: string | null;
          country: string | null;
          logo_path: string | null;
          settings: Json;
          created_by: string;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          country?: string | null;
          logo_path?: string | null;
          settings?: Json;
          created_by: string;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          country?: string | null;
          logo_path?: string | null;
          settings?: Json;
          created_by?: string;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organization_memberships: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          role: RolePreset;
          granted_capabilities: string[];
          revoked_capabilities: string[];
          status: MembershipStatus;
          invited_by: string | null;
          joined_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          role: RolePreset;
          granted_capabilities?: string[];
          revoked_capabilities?: string[];
          status?: MembershipStatus;
          invited_by?: string | null;
          joined_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          user_id?: string;
          role?: RolePreset;
          granted_capabilities?: string[];
          revoked_capabilities?: string[];
          status?: MembershipStatus;
          invited_by?: string | null;
          joined_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'organization_memberships_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'organization_memberships_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      organization_invitations: {
        Row: {
          id: string;
          organization_id: string;
          email: string;
          role: Exclude<RolePreset, 'owner'>;
          granted_capabilities: string[];
          token_hash: string;
          invited_by: string;
          expires_at: string;
          accepted_at: string | null;
          revoked_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          email: string;
          role: Exclude<RolePreset, 'owner'>;
          granted_capabilities?: string[];
          token_hash: string;
          invited_by: string;
          expires_at: string;
          accepted_at?: string | null;
          revoked_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          email?: string;
          role?: Exclude<RolePreset, 'owner'>;
          granted_capabilities?: string[];
          token_hash?: string;
          invited_by?: string;
          expires_at?: string;
          accepted_at?: string | null;
          revoked_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          organization_id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: 'audit_logs_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      households: {
        Row: {
          id: string;
          organization_id: string;
          household_code: string;
          display_name: string;
          general_area: string;
          exact_address: string | null;
          approx_lat: number | null;
          approx_lng: number | null;
          assigned_worker_id: string | null;
          notes: string | null;
          version: number;
          archived_at: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          household_code?: string;
          display_name: string;
          general_area?: string;
          exact_address?: string | null;
          approx_lat?: number | null;
          approx_lng?: number | null;
          assigned_worker_id?: string | null;
          notes?: string | null;
          version?: number;
          archived_at?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          household_code?: string;
          display_name?: string;
          general_area?: string;
          exact_address?: string | null;
          approx_lat?: number | null;
          approx_lng?: number | null;
          assigned_worker_id?: string | null;
          notes?: string | null;
          version?: number;
          archived_at?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      people: {
        Row: {
          id: string;
          organization_id: string;
          person_code: string;
          full_name: string;
          preferred_name: string | null;
          phone: string | null;
          email: string | null;
          general_area: string;
          birth_year: number | null;
          gender: string | null;
          assigned_worker_id: string | null;
          notes: string | null;
          version: number;
          archived_at: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          person_code?: string;
          full_name: string;
          preferred_name?: string | null;
          phone?: string | null;
          email?: string | null;
          general_area?: string;
          birth_year?: number | null;
          gender?: string | null;
          assigned_worker_id?: string | null;
          notes?: string | null;
          version?: number;
          archived_at?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          person_code?: string;
          full_name?: string;
          preferred_name?: string | null;
          phone?: string | null;
          email?: string | null;
          general_area?: string;
          birth_year?: number | null;
          gender?: string | null;
          assigned_worker_id?: string | null;
          notes?: string | null;
          version?: number;
          archived_at?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      household_members: {
        Row: {
          id: string;
          organization_id: string;
          household_id: string;
          person_id: string;
          relationship: HouseholdRelationship;
          is_primary_contact: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          household_id: string;
          person_id: string;
          relationship: HouseholdRelationship;
          is_primary_contact?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          household_id?: string;
          person_id?: string;
          relationship?: HouseholdRelationship;
          is_primary_contact?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'household_members_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'household_members_person_id_fkey';
            columns: ['person_id'];
            isOneToOne: false;
            referencedRelation: 'people';
            referencedColumns: ['id'];
          },
        ];
      };
      cases: {
        Row: {
          id: string;
          organization_id: string;
          case_number: string;
          title: string;
          case_type: string;
          description: string | null;
          household_id: string | null;
          person_id: string | null;
          assigned_worker_id: string | null;
          priority: CasePriority;
          status: CaseStatus;
          opened_at: string;
          closed_at: string | null;
          closed_by: string | null;
          closure_reason: string | null;
          version: number;
          archived_at: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          case_number?: string;
          title: string;
          case_type: string;
          description?: string | null;
          household_id?: string | null;
          person_id?: string | null;
          assigned_worker_id?: string | null;
          priority?: CasePriority;
          status?: CaseStatus;
          opened_at?: string;
          closed_at?: string | null;
          closed_by?: string | null;
          closure_reason?: string | null;
          version?: number;
          archived_at?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          case_number?: string;
          title?: string;
          case_type?: string;
          description?: string | null;
          household_id?: string | null;
          person_id?: string | null;
          assigned_worker_id?: string | null;
          priority?: CasePriority;
          status?: CaseStatus;
          opened_at?: string;
          closed_at?: string | null;
          closed_by?: string | null;
          closure_reason?: string | null;
          version?: number;
          archived_at?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      case_notes: {
        Row: {
          id: string;
          organization_id: string;
          case_id: string;
          author_id: string;
          body: string;
          is_internal: boolean;
          idempotency_key: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          case_id: string;
          author_id: string;
          body: string;
          is_internal?: boolean;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          case_id?: string;
          author_id?: string;
          body?: string;
          is_internal?: boolean;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'case_notes_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'case_notes_case_id_fkey';
            columns: ['case_id'];
            isOneToOne: false;
            referencedRelation: 'cases';
            referencedColumns: ['id'];
          },
        ];
      };
      case_tasks: {
        Row: {
          id: string;
          organization_id: string;
          case_id: string | null;
          title: string;
          description: string | null;
          assigned_to: string | null;
          due_at: string | null;
          priority: CasePriority;
          status: TaskStatus;
          completed_at: string | null;
          version: number;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          case_id?: string | null;
          title: string;
          description?: string | null;
          assigned_to?: string | null;
          due_at?: string | null;
          priority?: CasePriority;
          status?: TaskStatus;
          completed_at?: string | null;
          version?: number;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          case_id?: string | null;
          title?: string;
          description?: string | null;
          assigned_to?: string | null;
          due_at?: string | null;
          priority?: CasePriority;
          status?: TaskStatus;
          completed_at?: string | null;
          version?: number;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'case_tasks_case_id_fkey';
            columns: ['case_id'];
            isOneToOne: false;
            referencedRelation: 'cases';
            referencedColumns: ['id'];
          },
        ];
      };
      appointments: {
        Row: {
          id: string;
          organization_id: string;
          case_id: string | null;
          person_id: string | null;
          household_id: string | null;
          assigned_to: string | null;
          title: string;
          location: string | null;
          starts_at: string;
          ends_at: string | null;
          status: AppointmentStatus;
          notes: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          case_id?: string | null;
          person_id?: string | null;
          household_id?: string | null;
          assigned_to?: string | null;
          title: string;
          location?: string | null;
          starts_at: string;
          ends_at?: string | null;
          status?: AppointmentStatus;
          notes?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          case_id?: string | null;
          person_id?: string | null;
          household_id?: string | null;
          assigned_to?: string | null;
          title?: string;
          location?: string | null;
          starts_at?: string;
          ends_at?: string | null;
          status?: AppointmentStatus;
          notes?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_organization_with_owner: {
        Args: {
          p_name: string;
          p_slug: string;
          p_description?: string | null;
          p_contact_email?: string | null;
          p_country?: string | null;
        };
        Returns: string;
      };
      accept_organization_invitation: {
        Args: {
          p_token_hash: string;
        };
        Returns: string;
      };
      close_case_with_audit: {
        Args: {
          p_org_id: string;
          p_case_id: string;
          p_reason: string;
          p_expected_version: number;
        };
        Returns: Database['public']['Tables']['cases']['Row'];
      };
      reopen_case_with_audit: {
        Args: {
          p_org_id: string;
          p_case_id: string;
          p_reason: string;
          p_expected_version: number;
        };
        Returns: Database['public']['Tables']['cases']['Row'];
      };
      is_active_org_member: {
        Args: { p_org_id: string };
        Returns: boolean;
      };
      has_org_capability: {
        Args: { p_org_id: string; p_capability: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
