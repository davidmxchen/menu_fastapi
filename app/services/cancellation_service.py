from typing import Optional, Dict
from datetime import datetime
from app.models import OrderModule, CancellationRequest, CancellationValidation, CancellationInfo
import asyncio

class CancellationService:
    """Service for handling enhanced order cancellations"""
    
    def __init__(self, order_module: OrderModule):
        self.order_module = order_module
        self.cancellation_rules = {
            "customer": {
                "max_time_minutes": 5,
                "refund_percentage": 100,
                "allowed_statuses": ["NEW", "RECEIVED"],
                "requires_approval": False
            },
            "restaurant": {
                "max_time_minutes": 30,
                "refund_percentage": 100,
                "allowed_statuses": ["NEW", "RECEIVED", "IN_PROCESSING"],
                "requires_approval": False
            },
            "controller": {
                "max_time_minutes": 1440,  # 24 hours
                "refund_percentage": 100,
                "allowed_statuses": ["NEW", "RECEIVED", "IN_PROCESSING", "READY", "ASSIGNED"],
                "requires_approval": False
            },
            "driver": {
                "max_time_minutes": 0,  # Drivers cannot cancel orders
                "refund_percentage": 0,
                "allowed_statuses": [],
                "requires_approval": True
            }
        }
    
    async def validate_cancellation(self, order_package_id: str, request: CancellationRequest) -> CancellationValidation:
        """Validate cancellation request against business rules"""
        order_package = self.order_module.get_order_package(order_package_id)
        if not order_package:
            return CancellationValidation(allowed=False, reason="Order not found")
        
        rule = self.cancellation_rules.get(request.cancelled_by)
        if not rule:
            return CancellationValidation(allowed=False, reason="Invalid cancellation actor")
        
        # Check time limit
        order_age = (datetime.utcnow() - order_package.created_at).total_seconds() / 60
        if order_age > rule["max_time_minutes"]:
            return CancellationValidation(allowed=False, reason="Cancellation time limit exceeded")
        
        # Check status restrictions
        if order_package.package_status not in rule["allowed_statuses"]:
            return CancellationValidation(allowed=False, reason="Cancellation not allowed in current status")
        
        # Calculate refund amount
        refund_amount = self.calculate_refund_amount(order_package, rule)
        
        return CancellationValidation(
            allowed=True,
            refund_amount=refund_amount,
            requires_approval=rule["requires_approval"]
        )
    
    def calculate_refund_amount(self, order_package, rule: dict) -> float:
        """Calculate refund amount based on business rules"""
        order_total = order_package.order_info.get("total", 0)
        return order_total * (rule["refund_percentage"] / 100)
    
    async def process_cancellation(self, order_package_id: str, request: CancellationRequest) -> bool:
        """Process cancellation with all necessary updates"""
        # Validate cancellation
        validation = await self.validate_cancellation(order_package_id, request)
        if not validation.allowed:
            raise ValueError(f"Cancellation not allowed: {validation.reason}")
        
        # Update order status
        success = self.order_module.cancel_package(order_package_id, request.cancellation_reason)
        if not success:
            return False
        
        # Create cancellation log
        cancellation_info = CancellationInfo(
            order_package_id=order_package_id,
            cancelled_by=request.cancelled_by,
            cancellation_source=request.cancellation_source,
            cancellation_reason=request.cancellation_reason,
            refund_amount=validation.refund_amount,
            notes=request.notes
        )
        
        # Save cancellation log
        self.order_module.create_cancellation_log(cancellation_info)
        
        # Log the cancellation in package log
        self.order_module.log_package_cancelled(
            order_package_id,
            request.cancellation_reason,
            None,  # driver_id
            None,  # driver_name
            request.cancelled_by
        )
        
        return True
    
    async def process_refund_for_cancellation(self, order_package_id: str, cancellation_info: CancellationInfo) -> bool:
        """Process refund for cancelled order"""
        if not cancellation_info.refund_amount or cancellation_info.refund_amount <= 0:
            return True  # No refund needed
        
        try:
            # Get payment transaction
            payment_transaction = self.order_module.get_payment_transaction_by_order(order_package_id)
            if not payment_transaction:
                print(f"No payment transaction found for order {order_package_id}")
                return False
            
            # Create refund transaction
            from app.models import RefundTransaction
            refund_transaction = RefundTransaction(
                payment_transaction_id=payment_transaction.payment_transaction_id,
                delivery_transaction_id=order_package_id,
                order_package_id=order_package_id,
                refund_amount=cancellation_info.refund_amount,
                refund_reason=f"Cancellation: {cancellation_info.cancellation_reason}",
                refund_type="full" if cancellation_info.refund_amount >= payment_transaction.amount else "partial",
                status="pending"
            )
            
            refund_id = self.order_module.create_refund_transaction(refund_transaction)
            if refund_id:
                # Update cancellation info
                cancellation_info.refund_status = "processed"
                cancellation_info.processed_at = datetime.utcnow()
                return True
            else:
                return False
                
        except Exception as e:
            print(f"Error processing refund for cancellation: {e}")
            return False 