"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, CheckCircle2, AlertCircle, FileText } from "lucide-react";

interface SyncResult {
  synced: string[];
  errors: { file: string; message: string }[];
}

export default function SyncSettingsPage() {
  const [result, setResult] = useState<SyncResult | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/admin/sync-workflows", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sync failed");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error — could not reach server");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold">File Sync</h2>
        <p className="text-muted-foreground">
          Sync workflow templates from YAML files in{" "}
          <code className="text-xs bg-muted px-1.5 py-0.5 rounded">/workflows/</code> into the database.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">How it works</CardTitle>
          <CardDescription>
            Any <code>.yaml</code> file in the <code>/workflows/</code> directory is automatically
            loaded as a workflow template on app startup. File-managed templates are read-only in the
            UI — to change them, edit the YAML file and click Sync (or restart the app).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleSync} disabled={syncing}>
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing…" : "Sync from Files"}
          </Button>
        </CardContent>
      </Card>

      {error && (
        <Card className="border-destructive">
          <CardContent className="flex items-start gap-2 py-4 text-destructive">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <p className="text-sm">{error}</p>
          </CardContent>
        </Card>
      )}

      {result && (
        <div className="space-y-3">
          {result.synced.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Synced ({result.synced.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {result.synced.map((id) => (
                    <Badge key={id} variant="success" className="gap-1">
                      <FileText className="h-3 w-3" />
                      {id}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {result.errors.length > 0 && (
            <Card className="border-destructive/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-destructive" />
                  Errors ({result.errors.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {result.errors.map((e) => (
                    <div key={e.file} className="text-sm">
                      <code className="text-xs bg-muted px-1 rounded">{e.file}</code>
                      <p className="text-destructive text-xs mt-0.5">{e.message}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {result.synced.length === 0 && result.errors.length === 0 && (
            <Card>
              <CardContent className="py-4 text-sm text-muted-foreground">
                No YAML files found in <code>/workflows/</code>.
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
