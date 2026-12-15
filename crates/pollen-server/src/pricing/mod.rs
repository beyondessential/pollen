//! The internal hosting cost model and its configuration (spec COST).

pub mod config;
pub mod model;
pub mod wizard;

pub use config::{BUNDLED_PRICING, Confidence, Display, Param, PricingConfig, ServerBox};
pub use model::{
	CentralHosting, CloneMode, CostBreakdown, CostInput, CostLine, DisplayTotal, LineId, Services,
	SizeBy, SizedInput,
};
pub use wizard::{FacilityGuess, OpenLine, PlanCost, PlanOverrides, price_plan};
