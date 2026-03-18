import { useState, useEffect, useCallback } from 'react';
import './App.css';
import {
  uploadFile,
  exportSelectedVisits,
  getDocuments,
  getFileResult,
  getVisitPages,
  pageImageUrl,
} from './api';

const RECENT_FILES_COUNT = 4;

function App() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedVisits, setSelectedVisits] = useState([]);

  const [selectedFileId, setSelectedFileId] = useState(null);
  const [selectedDocName, setSelectedDocName] = useState(null);
  const [fileResult, setFileResult] = useState(null);
  const [fileResultLoading, setFileResultLoading] = useState(false);
  const [fileResultError, setFileResultError] = useState(null);

  const [selectedVisitNumber, setSelectedVisitNumber] = useState(null);
  const [visitData, setVisitData] = useState(null);
  const [visitLoading, setVisitLoading] = useState(false);
  const [visitError, setVisitError] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const refreshDocuments = useCallback(() => {
    return getDocuments()
      .then((data) => setDocuments(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setLoading(true);
    refreshDocuments();
  }, [refreshDocuments]);

  useEffect(() => {
    if (!selectedFileId) {
      setFileResult(null);
      setSelectedVisitNumber(null);
      setVisitData(null);
      return;
    }
    setFileResultLoading(true);
    setFileResultError(null);
    getFileResult(selectedFileId)
      .then((data) => {
        setFileResult(data);
        setSelectedDocName(data.name || 'Unnamed');
        setSelectedVisitNumber(null);
        setVisitData(null);
      })
      .catch((err) => {
        setFileResultError(err.message);
        setFileResult(null);
      })
      .finally(() => setFileResultLoading(false));
  }, [selectedFileId]);

  useEffect(() => {
    if (!selectedFileId || selectedVisitNumber == null) {
      setVisitData(null);
      return;
    }
    setVisitLoading(true);
    setVisitError(null);
    getVisitPages(selectedFileId, selectedVisitNumber)
      .then(setVisitData)
      .catch((err) => {
        setVisitError(err.message);
        setVisitData(null);
      })
      .finally(() => setVisitLoading(false));
  }, [selectedFileId, selectedVisitNumber]);

  const handleUpload = useCallback(
    (file) => {
      if (!file || file.type !== 'application/pdf') {
        setUploadError('Please select a PDF file.');
        return;
      }
      setUploadError(null);
      setUploading(true);
      uploadFile(file)
        .then(() => {
          setLoading(true);
          return refreshDocuments();
        })
        .catch((err) => setUploadError(err.message))
        .finally(() => setUploading(false));
    },
    [refreshDocuments],
  );

  const handleExportSelectedVisits = () => {
    if (!selectedFileId || selectedVisits.length === 0) return;
    exportSelectedVisits(selectedFileId, selectedVisits).catch((err) => {
      setUploadError(err.message);
    });
  };

  const toggleVisitSelection = (visitNumber) => {
    if (selectedVisits.includes(visitNumber)) {
      setSelectedVisits(selectedVisits.filter((v) => v !== visitNumber));
    } else {
      setSelectedVisits([...selectedVisits, visitNumber].sort((a, b) => a - b));
    }
  };

  const visits = fileResult?.result?.visits ?? [];
  const recentFiles = documents.slice(0, RECENT_FILES_COUNT);
  const isFileView = selectedFileId != null;

  return (
    <div className="app">
      {!isFileView ? (
        <>
          <header className="app-header">
            <h1>Therapy AI</h1>
          </header>

          <section className="upload-section card">
            <h2>Upload PDF</h2>
            <div
              className={`upload-zone ${dragOver ? 'drag-over' : ''} ${uploading ? 'uploading' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer?.files?.[0];
                if (file) handleUpload(file);
              }}
            >
              <input
                type="file"
                accept="application/pdf"
                className="upload-input"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target?.files?.[0];
                  if (file) handleUpload(file);
                  e.target.value = '';
                }}
              />
              {uploading ? (
                <p className="upload-text">Uploading…</p>
              ) : (
                <p className="upload-text">Drop a PDF here or click to browse</p>
              )}
            </div>
            {uploadError && <p className="error upload-error">{uploadError}</p>}
          </section>

          <section className="files-section card">
            <h2>Recent files</h2>
            {loading && <p>Loading documents…</p>}
            {error && <p className="error">{error}</p>}
            {!loading && !error && (
              <ul className="files-list">
                {recentFiles.length === 0 ? (
                  <li className="files-empty">No documents yet. Upload a PDF above.</li>
                ) : (
                  recentFiles.map((doc) => (
                    <li key={doc._id}>
                      <button
                        type="button"
                        className="file-item-btn"
                        onClick={() => setSelectedFileId(doc._id)}
                      >
                        <span className="file-name">{doc.name ?? 'Unnamed'}</span>
                        {doc.status && (
                          <span className="file-status">{doc.status}</span>
                        )}
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </section>
        </>
      ) : (
        <div className="file-view">
          <header className="file-view-header">
            <button
              type="button"
              className="back-btn"
              onClick={() => {
                setSelectedFileId(null);
                setSelectedVisits([]);
              }}
            >
              ← Back
            </button>
            <span className="file-view-title">{selectedDocName}</span>
            <div className="file-view-actions">
              <button
                type="button"
                className="export-btn"
                disabled={selectedVisits.length === 0}
                onClick={handleExportSelectedVisits}
              >
                Export selected PDF ({selectedVisits.length} selected)
              </button>
            </div>
          </header>

          <div className="file-view-body">
            <aside className="sidebar">
              {fileResultLoading && <p>Loading…</p>}
              {fileResultError && <p className="error">{fileResultError}</p>}
              {!fileResultLoading && !fileResultError && (
                <>
                  <h3 className="sidebar-title">Visits</h3>
                  {visits.length === 0 ? (
                    <p className="sidebar-empty">No visits (file may still be processing).</p>
                  ) : (
                    <ul className="visits-list">
                      {visits.map((v) => (
                        <li key={v.visitNumber} className="visit-row">
                          <input
                            type="checkbox"
                            className="visit-checkbox"
                            checked={selectedVisits.includes(v.visitNumber)}
                            onChange={() => toggleVisitSelection(v.visitNumber)}
                            onClick={(e) => e.stopPropagation()}
                          />
                          <button
                            type="button"
                            className={`visit-btn ${selectedVisitNumber === v.visitNumber ? 'active' : ''}`}
                            onClick={() => setSelectedVisitNumber(v.visitNumber)}
                          >
                            <span className="visit-num">Visit {v.visitNumber}</span>
                            {v.visitDate && (
                              <span className="visit-date">{v.visitDate}</span>
                            )}
                            <span className="page-count">
                              {v.pageCount ?? v.pages?.length ?? 0} pages
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </aside>

            <main className="main-content">
              {selectedVisitNumber == null ? (
                <div className="main-placeholder">
                  Select a visit from the sidebar to view pages.
                </div>
              ) : (
                <>
                  {visitLoading && <p>Loading pages…</p>}
                  {visitError && <p className="error">{visitError}</p>}
                  {!visitLoading && !visitError && visitData && (
                    <div className="pages-view">
                      {visitData.visitDate && (
                        <p className="visit-date-bar">
                          Visit {selectedVisitNumber} — {visitData.visitDate}
                        </p>
                      )}
                      <div className="pages-scroll">
                        {visitData.pages?.length > 0 ? (
                          visitData.pages.map((page, idx) => (
                            <div key={page.pageLabel ?? idx} className="page-block">
                              <img
                                src={pageImageUrl(visitData.file_id, page.image)}
                                alt={`Page ${page.pageLabel ?? page.pageNumber ?? idx + 1}`}
                                className="page-image"
                              />
                              <p className="page-label">
                                Page {page.pageLabel ?? page.pageNumber ?? idx + 1}
                              </p>
                            </div>
                          ))
                        ) : (
                          <p>No pages for this visit.</p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </main>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
