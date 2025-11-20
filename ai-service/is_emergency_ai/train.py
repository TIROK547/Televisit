import json
import torch
from torch.utils.data import Dataset, DataLoader
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from torch.optim import AdamW
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, classification_report
from tqdm import tqdm
import os
from datetime import datetime
import numpy as np


class SymptomDataset(Dataset):
    def __init__(self, texts, labels, tokenizer, max_len=128):
        self.texts = texts
        self.labels = labels
        self.tokenizer = tokenizer
        self.max_len = max_len

    def __len__(self):
        return len(self.texts)

    def __getitem__(self, idx):
        text = self.texts[idx]
        label = self.labels[idx]
        encoding = self.tokenizer(
            text,
            truncation=True,
            padding='max_length',
            max_length=self.max_len,
            return_tensors='pt'
        )
        return {
            'input_ids': encoding['input_ids'].squeeze(),
            'attention_mask': encoding['attention_mask'].squeeze(),
            'labels': torch.tensor(label, dtype=torch.long)
        }


def evaluate_model(model, dataloader, device):
    """Evaluate model and return metrics"""
    model.eval()
    predictions = []
    true_labels = []
    total_loss = 0

    with torch.no_grad():
        for batch in dataloader:
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels = batch["labels"].to(device)

            outputs = model(input_ids, attention_mask=attention_mask, labels=labels)
            loss = outputs.loss
            total_loss += loss.item()

            preds = torch.argmax(outputs.logits, dim=1)
            predictions.extend(preds.cpu().numpy())
            true_labels.extend(labels.cpu().numpy())

    accuracy = accuracy_score(true_labels, predictions)
    precision, recall, f1, _ = precision_recall_fscore_support(
        true_labels, predictions, average='binary'
    )

    return {
        'loss': total_loss / len(dataloader),
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1': f1
    }


def train_model(
        data_path="data/dataset.json",
        model_name="bert-base-multilingual-cased",
        model_dir="model",
        epochs=3,
        batch_size=8,
        learning_rate=2e-5,
        max_len=128,
        load_existing=True,
        save_checkpoints=True
):
    """
    Train the symptom classification model

    Args:
        data_path: Path to training data JSON
        model_name: Pretrained model to use
        model_dir: Directory to save models
        epochs: Number of training epochs
        batch_size: Training batch size
        learning_rate: Learning rate
        max_len: Maximum sequence length
        load_existing: Whether to continue training from existing model
        save_checkpoints: Whether to save checkpoints after each epoch
    """

    # Create directories
    os.makedirs(model_dir, exist_ok=True)
    os.makedirs(f"{model_dir}/checkpoints", exist_ok=True)

    # Load dataset
    print("📂 Loading dataset...")
    with open(data_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    texts = [item["symptoms"] for item in data]
    labels = [item["is_emergency"] for item in data]

    print(f"📊 Dataset size: {len(texts)} samples")
    print(f"   Emergency cases: {sum(labels)} ({sum(labels) / len(labels) * 100:.1f}%)")
    print(f"   Non-emergency: {len(labels) - sum(labels)} ({(len(labels) - sum(labels)) / len(labels) * 100:.1f}%)")

    # Split data
    train_texts, val_texts, train_labels, val_labels = train_test_split(
        texts, labels, test_size=0.2, random_state=42, stratify=labels
    )

    # Load tokenizer
    print(f"\n🔤 Loading tokenizer: {model_name}")
    tokenizer_path = f"{model_dir}/tokenizer" if load_existing and os.path.exists(
        f"{model_dir}/tokenizer") else model_name
    tokenizer = AutoTokenizer.from_pretrained(tokenizer_path)

    # Load or create model
    if load_existing and os.path.exists(f"{model_dir}/pytorch_model.bin"):
        print(f"♻️ Loading existing model from {model_dir}")
        model = AutoModelForSequenceClassification.from_pretrained(model_dir, num_labels=2)
        print("   Continuing training from checkpoint...")
    else:
        print(f"🆕 Creating new model from {model_name}")
        model = AutoModelForSequenceClassification.from_pretrained(model_name, num_labels=2)

    # Create datasets
    train_dataset = SymptomDataset(train_texts, train_labels, tokenizer, max_len)
    val_dataset = SymptomDataset(val_texts, val_labels, tokenizer, max_len)
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=batch_size)

    # Setup training
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"💻 Using device: {device}")
    model.to(device)

    optimizer = AdamW(model.parameters(), lr=learning_rate)

    # Training history
    history = {
        'train_loss': [],
        'val_loss': [],
        'val_accuracy': [],
        'val_f1': []
    }

    best_f1 = 0

    # Training loop
    print(f"\n🚀 Starting training for {epochs} epochs...")
    print("=" * 80)

    for epoch in range(epochs):
        print(f"\n📍 Epoch {epoch + 1}/{epochs}")
        print("-" * 80)

        # Training
        model.train()
        total_loss = 0
        train_bar = tqdm(train_loader, desc="Training")

        for batch in train_bar:
            optimizer.zero_grad()
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels = batch["labels"].to(device)

            outputs = model(input_ids, attention_mask=attention_mask, labels=labels)
            loss = outputs.loss
            loss.backward()
            optimizer.step()

            total_loss += loss.item()
            train_bar.set_postfix({'loss': f'{loss.item():.4f}'})

        avg_train_loss = total_loss / len(train_loader)

        # Validation
        print("\n📊 Evaluating on validation set...")
        val_metrics = evaluate_model(model, val_loader, device)

        # Update history
        history['train_loss'].append(avg_train_loss)
        history['val_loss'].append(val_metrics['loss'])
        history['val_accuracy'].append(val_metrics['accuracy'])
        history['val_f1'].append(val_metrics['f1'])

        # Print metrics
        print(f"\n📈 Results:")
        print(f"   Train Loss:     {avg_train_loss:.4f}")
        print(f"   Val Loss:       {val_metrics['loss']:.4f}")
        print(f"   Val Accuracy:   {val_metrics['accuracy']:.4f}")
        print(f"   Val Precision:  {val_metrics['precision']:.4f}")
        print(f"   Val Recall:     {val_metrics['recall']:.4f}")
        print(f"   Val F1-Score:   {val_metrics['f1']:.4f}")

        # Save checkpoint
        if save_checkpoints:
            checkpoint_dir = f"{model_dir}/checkpoints/epoch_{epoch + 1}"
            os.makedirs(checkpoint_dir, exist_ok=True)
            model.save_pretrained(checkpoint_dir)
            tokenizer.save_pretrained(checkpoint_dir)

            # Save training info
            with open(f"{checkpoint_dir}/metrics.json", "w") as f:
                json.dump({
                    'epoch': epoch + 1,
                    'train_loss': avg_train_loss,
                    'val_metrics': val_metrics,
                    'timestamp': datetime.now().isoformat()
                }, f, indent=2)

            print(f"💾 Checkpoint saved to {checkpoint_dir}")

        # Save best model
        if val_metrics['f1'] > best_f1:
            best_f1 = val_metrics['f1']
            model.save_pretrained(model_dir)
            tokenizer.save_pretrained(f"{model_dir}/tokenizer")
            print(f"⭐ New best model! F1-Score: {best_f1:.4f}")

    # Save final model
    print("\n" + "=" * 80)
    print("✅ Training complete!")
    model.save_pretrained(model_dir)
    tokenizer.save_pretrained(f"{model_dir}/tokenizer")

    # Save training history
    with open(f"{model_dir}/training_history.json", "w") as f:
        json.dump(history, f, indent=2)

    print(f"💾 Final model saved to {model_dir}")
    print(f"📊 Best validation F1-Score: {best_f1:.4f}")

    return model, history


# Example usage
if __name__ == "__main__":
    # First training - creates new model
    model, history = train_model(
        data_path="data/dataset.json",
        model_dir="model",
        epochs=3,
        batch_size=8,
        learning_rate=2e-5,
        load_existing=False,  # Set to False for first training
        save_checkpoints=True
    )

    # Additional training - continues from existing model
    # model, history = train_model(
    #     data_path="data/new_dataset.json",
    #     model_dir="model",
    #     epochs=2,
    #     batch_size=8,
    #     learning_rate=1e-5,  # Lower learning rate for fine-tuning
    #     load_existing=True,  # Set to True to continue training
    #     save_checkpoints=True
    # )