import { useRef } from 'react';
import { Paperclip, X, Upload, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AssignmentFile } from '@/types/assignment';
import { cn } from '@/lib/utils';

interface FileManagerProps {
  files: AssignmentFile[];
  assignmentId: string;
  onAddFile: (assignmentId: string, file: AssignmentFile) => void;
  onRemoveFile: (assignmentId: string, fileId: string) => void;
}

export function FileManager({ files, assignmentId, onAddFile, onRemoveFile }: FileManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    for (const file of Array.from(selectedFiles)) {
      // In a real app, this would upload to the backend
      // POST /api/assignments/:id/files
      const newFile: AssignmentFile = {
        id: crypto.randomUUID(),
        name: file.name,
        url: URL.createObjectURL(file), // Temporary URL for demo
        size: file.size,
      };
      onAddFile(assignmentId, newFile);
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (fileId: string) => {
    // In a real app, this would call DELETE /api/files
    onRemoveFile(assignmentId, fileId);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="mt-3 pt-3 border-t border-border/50">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Paperclip className="h-3 w-3" />
          Files ({files.length})
        </span>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-3 w-3 mr-1" />
          Add
        </Button>
      </div>

      {files.length > 0 && (
        <div className="space-y-1.5">
          {files.map((file) => (
            <div
              key={file.id}
              className={cn(
                'flex items-center gap-2 p-2 rounded-md bg-muted/50',
                'group hover:bg-muted transition-colors'
              )}
            >
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <a
                href={file.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 text-xs text-foreground hover:text-primary truncate"
              >
                {file.name}
              </a>
              <span className="text-[10px] text-muted-foreground shrink-0">
                {formatFileSize(file.size)}
              </span>
              <button
                onClick={() => handleRemoveFile(file.id)}
                className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-muted-foreground hover:text-destructive transition-all"
                aria-label="Remove file"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
