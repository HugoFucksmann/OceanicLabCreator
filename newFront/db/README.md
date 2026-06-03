# Supabase Database Schema for newFront

This directory contains a single, consolidated `schema.sql` file designed to set up the Supabase database for the `newFront` application.

## Purpose

The `schema.sql` file is a complete, idempotent script that recreates the entire database schema from scratch. It is optimized and aligned with the specific data models and requirements of the `newFront` application.

This approach replaces the multiple, incremental migration files in `supabase/migrations/` with a single source of truth, making it easier to manage, version, and reset the database during development.

## How to Use

1.  **Navigate to the Supabase project dashboard.**
2.  **Go to the SQL Editor.**
3.  **Copy the entire content of `schema.sql`.**
4.  **Paste it into the SQL Editor.**
5.  **Run the script.**

This will drop existing tables (if they exist) and recreate the entire schema, ensuring it is clean and perfectly aligned with the `newFront` application's needs.
