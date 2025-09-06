import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import './BulkMailer.css';

const BulkMailer = () => {
    const [recipients, setRecipients] = useState('');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [useHTML, setUseHTML] = useState(false);
    const [attachedFiles, setAttachedFiles] = useState([]);
    const [embeddedImages, setEmbeddedImages] = useState([]);
    const [sendStatus, setSendStatus] = useState('Send email');

    const fileInputRef = useRef(null);
    const imageInputRef = useRef(null);
    const messageTextAreaRef = useRef(null);

    // Handle clipboard paste events
    useEffect(() => {
        const handlePaste = (event) => {
            const clipboardData = event.clipboardData || window.clipboardData;
            const items = clipboardData.items;

            // Check if we're focused on the message textarea or the document
            const isMessageFocused = document.activeElement === messageTextAreaRef.current;

            for (let i = 0; i < items.length; i++) {
                const item = items[i];

                // Check if the item is an image
                if (item.type.indexOf('image') !== -1) {
                    event.preventDefault(); // Prevent default paste behavior for images

                    const blob = item.getAsFile();
                    if (blob) {
                        handlePastedImage(blob);
                    }
                    break; // Process only the first image found
                }
            }
        };

        // Add event listener to the document to catch paste events globally
        document.addEventListener('paste', handlePaste);

        return () => {
            document.removeEventListener('paste', handlePaste);
        };
    }, []);

    const handlePastedImage = (file) => {
        // Generate a filename for the pasted image
        const timestamp = new Date().getTime();
        const fileName = `pasted-image-${timestamp}.png`;

        // Create a new file with the generated name
        const renamedFile = new File([file], fileName, { type: file.type });

        const reader = new FileReader();
        reader.onload = (e) => {
            const imageData = {
                id: Date.now() + Math.random(),
                file: renamedFile,
                url: e.target.result,
                name: fileName,
                isPasted: true
            };

            setEmbeddedImages(prev => [...prev, imageData]);

            // Show a notification that image was added
            showNotification('Image pasted successfully! Click "Insert" to add it to your message.');
        };
        reader.readAsDataURL(file);
    };

    const showNotification = (message) => {
        // Create a simple notification
        const notification = document.createElement('div');
        notification.className = 'paste-notification';
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 3000);
    };

    const handleFileAttachment = (event) => {
        const files = Array.from(event.target.files);
        setAttachedFiles(prev => [...prev, ...files]);
    };

    const handleImageUpload = (event) => {
        const files = Array.from(event.target.files);
        files.forEach(file => {
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const imageData = {
                        id: Date.now() + Math.random(),
                        file: file,
                        url: e.target.result,
                        name: file.name,
                        isPasted: false
                    };
                    setEmbeddedImages(prev => [...prev, imageData]);
                };
                reader.readAsDataURL(file);
            }
        });
    };

    const insertImageIntoMessage = (imageUrl, imageName) => {
        const imageTag = useHTML
            ? `<img src="${imageUrl}" alt="${imageName}" style="max-width: 100%; height: auto; margin: 10px 0;" />`
            : `[Image: ${imageName}]\n`;

        // Get current cursor position in textarea
        const textarea = messageTextAreaRef.current;
        const startPos = textarea.selectionStart;
        const endPos = textarea.selectionEnd;

        // Insert image at cursor position
        const newMessage = message.substring(0, startPos) + imageTag + message.substring(endPos);
        setMessage(newMessage);

        // Set cursor position after the inserted image
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(startPos + imageTag.length, startPos + imageTag.length);
        }, 0);
    };

    const removeAttachment = (index) => {
        setAttachedFiles(prev => prev.filter((_, i) => i !== index));
    };

    const removeImage = (id) => {
        setEmbeddedImages(prev => prev.filter(img => img.id !== id));
    };

    const handleSendEmail = async () => {
        const recList = recipients.split(',').map(r => r.trim());
        const payload = {
            recipient: recList,
            subject: subject
        }
        // Email sending logic here
        try {
            setSendStatus('Sending...')
            const res = await axios.post(`${process.env.REACT_APP_BASE_URL}/sendBulkMailer`, payload, {
                headers: {
                    'x-api-key': process.env.REACT_APP_API_KEY,
                    'Content-Type': 'application/json'
                }
            })
            if(res.data.status == 200){
                alert('Sent successfully!')
                setSendStatus('Send Email')
            }
        } catch (err) {
            alert("Failed!")
            console.log(err)
        }
    };

    const handleMessageKeyDown = (event) => {
        // Handle Ctrl+V specifically in the message area for better UX
        if (event.ctrlKey && event.key === 'v') {
            // The global paste handler will take care of the image processing
            // This is just to ensure the textarea stays focused
        }
    };

    return (
        <div className="bulk-mailer">
            <header className="header">
                <h1 className="logo">SAE Bulk <span>Mailer</span></h1>
            </header>

            <main className="main-content">
                <div className="hero-section">
                    <h2 className="hero-title">SAE Mailer</h2>
                    <p className="hero-subtitle">Let's send some emails today!</p>
                </div>

                {/* Paste instruction */}
                {/* <div className="paste-instruction">
                    <span className="paste-icon">📋</span>
                    <span>Tip: Press <kbd>Ctrl</kbd> + <kbd>V</kbd> to paste images directly!</span>
                </div> */}

                <form className="email-form">
                    <div className="form-group">
                        <label className="form-label">Recipients</label>
                        <textarea
                            className="form-input recipients-input"
                            placeholder="Enter email addresses separated by commas"
                            value={recipients}
                            onChange={(e) => setRecipients(e.target.value)}
                        />
                        <div className="form-hint">Example: john@example.com, jane@example.com</div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Subject</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Enter email subject"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                        />
                    </div>

                    {/* <div className="form-group">
                        <label className="form-label">Message</label>
                        <div className="html-toggle">
                            <input
                                type="checkbox"
                                id="html-formatting"
                                checked={useHTML}
                                onChange={(e) => setUseHTML(e.target.checked)}
                            />
                            <label htmlFor="html-formatting">Use HTML formatting</label>
                        </div>

                        <div className="message-container">
                            <textarea
                                ref={messageTextAreaRef}
                                className="form-input message-input"
                                placeholder="Write your message here... (Paste images with Ctrl+V)"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                onKeyDown={handleMessageKeyDown}
                            />

                            <div className="message-toolbar">
                                <button
                                    type="button"
                                    className="toolbar-btn"
                                    onClick={() => imageInputRef.current?.click()}
                                    title="Insert Image"
                                >
                                    🖼️ Add Image
                                </button>

                                <button
                                    type="button"
                                    className="toolbar-btn"
                                    onClick={() => fileInputRef.current?.click()}
                                    title="Attach File"
                                >
                                    📎 Attach File
                                </button>
                            </div>
                        </div>

                        <div className="form-hint">Line breaks will be preserved in the email</div>
                    </div> */}

                    {/* Embedded Images Preview */}
                    {embeddedImages.length > 0 && (
                        <div className="form-group">
                            <label className="form-label">Embedded Images</label>
                            <div className="images-preview">
                                {embeddedImages.map((img) => (
                                    <div key={img.id} className="image-preview">
                                        <img src={img.url} alt={img.name} className="preview-image" />
                                        <div className="image-actions">
                                            <button
                                                type="button"
                                                className="insert-btn"
                                                onClick={() => insertImageIntoMessage(img.url, img.name)}
                                            >
                                                Insert
                                            </button>
                                            <button
                                                type="button"
                                                className="remove-btn"
                                                onClick={() => removeImage(img.id)}
                                            >
                                                ×
                                            </button>
                                        </div>
                                        <div className="image-info">
                                            <div className="image-name">{img.name}</div>
                                            {img.isPasted && <div className="pasted-badge">Pasted</div>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* File Attachments */}
                    {attachedFiles.length > 0 && (
                        <div className="form-group">
                            <label className="form-label">Attachments</label>
                            <div className="attachments-list">
                                {attachedFiles.map((file, index) => (
                                    <div key={index} className="attachment-item">
                                        <span className="attachment-icon">📄</span>
                                        <span className="attachment-name">{file.name}</span>
                                        <span className="attachment-size">({(file.size / 1024).toFixed(1)} KB)</span>
                                        <button
                                            type="button"
                                            className="remove-attachment"
                                            onClick={() => removeAttachment(index)}
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <button
                        type="button"
                        className="send-button"
                        onClick={handleSendEmail}
                    >
                        {sendStatus}
                    </button>
                </form>
            </main>

            {/* Hidden file inputs */}
            <input
                ref={fileInputRef}
                type="file"
                multiple
                style={{ display: 'none' }}
                onChange={handleFileAttachment}
            />

            <input
                ref={imageInputRef}
                type="file"
                multiple
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleImageUpload}
            />
        </div>
    );
};

export default BulkMailer;
