"use client";

import React, { useEffect, useState } from 'react';
import { useAuth, useUser } from '@clerk/nextjs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { FileText, Plus, Trash2, Loader2, BookOpen, RefreshCw } from "lucide-react";

interface Document {
  id: string;
  filename: string;
  status: 'PROCESSING' | 'INDEXED' | 'ERROR';
  createdAt: string;
}

export default function KnowledgeBasePage() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  // Summary state
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isFetchingSummary, setIsFetchingSummary] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  useEffect(() => {
    fetchDocs();
  }, []);

  const { getToken } = useAuth();

  async function buildDocumentHeaders() {
    const token = await getToken?.();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const defaultOrganizationId =
      process.env.NEXT_PUBLIC_DEFAULT_ORGANIZATION_ID ||
      (process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === 'true' ? 'dev-org' : undefined);
    if (defaultOrganizationId) {
      headers['x-organization-id'] = defaultOrganizationId;
    }

    return headers;
  }

  async function fetchDocs() {
    try {
      const headers = await buildDocumentHeaders();
      const res = await fetch('/api/documents', { headers });
      const data = await res.json();
      setDocs(Array.isArray(data) ? data : []);
    } catch (e) {
      toast.error("Failed to load documents");
      setDocs([]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const headers = await buildDocumentHeaders();
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers,
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      toast.success("Document uploaded and indexing started");
      setFile(null);
      fetchDocs();
    } catch (e) {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const headers = await buildDocumentHeaders();
      const res = await fetch('/api/documents/' + id, {
        method: 'DELETE',
        headers,
      });
      if (!res.ok) throw new Error('Delete failed');
      toast.success("Document removed");
      fetchDocs();
    } catch (e) {
      toast.error("Failed to delete document");
    }
  }

  async function openSummary(doc: Document) {
    setSelectedDoc(doc);
    setSummary(null);
    setIsFetchingSummary(true);
    try {
      const headers = await buildDocumentHeaders();
      const res = await fetch(`/api/documents/${doc.id}/summary`, { headers });
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
      } else {
        setSummary("No summary available for this document.");
      }
    } catch (e) {
      setSummary("Error loading summary.");
    } finally {
      setIsFetchingSummary(false);
    }
  }

  async function regenerateSummary() {
    if (!selectedDoc) return;
    setIsSummarizing(true);
    try {
      const headers = await buildDocumentHeaders();
      const res = await fetch(`/api/documents/${selectedDoc.id}/summarize`, {
        method: 'POST',
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
        toast.success("Summary updated!");
      } else {
        toast.error("Failed to regenerate summary");
      }
    } catch (e) {
      toast.error("Error regenerating summary");
    } finally {
      setIsSummarizing(false);
    }
  }

  return (
    <div className="p-8 space-y-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <div className="flex flex-col">
          <h1 className="text-3xl font-bold tracking-tight">Knowledge Base</h1>
          <p className="text-muted-foreground">Manage the documents that power your AI chatbot.</p>
        </div>

        <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
          <Button className="gap-2" onClick={() => setIsUploadOpen(true)}>
            <Plus className="w-4 h-4" /> Upload Document
          </Button>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Document</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="file">Select File</Label>
                <Input
                  id="file"
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
              <Button
                onClick={handleUpload}
                disabled={!file || uploading}
                className="w-full"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                {uploading ? "Indexing..." : "Start Indexing"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Indexed Documents</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Filename</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created At</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {docs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                      No documents found. Start by uploading your first one.
                    </TableCell>
                  </TableRow>
                ) : (
                  docs.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell className="font-medium flex items-center gap-2">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                        {doc.filename}
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          doc.status === 'INDEXED' ? 'bg-green-100 text-green-700' :
                          doc.status === 'ERROR' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {doc.status}
                        </span>
                      </TableCell>
                      <TableCell>{new Date(doc.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openSummary(doc)}
                          className="gap-2"
                        >
                          <BookOpen className="w-4 h-4" /> Summary
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(doc.id)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Summary Dialog */}
      <Dialog open={!!selectedDoc} onOpenChange={() => setSelectedDoc(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-sky-500" />
              Document Summary: {selectedDoc?.filename}
            </DialogTitle>
          </DialogHeader>
          <div className="py-6 space-y-4">
            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap min-h-[200px] max-h-[60vh] overflow-y-auto">
              {isFetchingSummary ? (
                <div className="flex items-center justify-center h-full py-20">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                summary || "No summary available."
              )}
            </div>
            <div className="flex justify-end">
              <Button
                onClick={regenerateSummary}
                disabled={isSummarizing}
                variant="outline"
                className="gap-2"
              >
                {isSummarizing ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Regenerating...</>
                ) : (
                  <><RefreshCw className="w-4 h-4" /> Regenerate Summary</>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
